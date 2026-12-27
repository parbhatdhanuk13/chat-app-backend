// sockets/chat.js
const { Op } = require("sequelize");
const { Message } = require("../models");
const socketAuth = require("../middleware/socketAuth");

// userId -> socket.id  (to route messages to online users)
const onlineUsers = new Map();

const chatSocket = (io) => {
  // Run auth middleware on every new connection
  io.use(socketAuth);

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    console.log(`🔌 User ${userId} connected on socket ${socket.id}`);

    // Mark online
    onlineUsers.set(userId, socket.id);

    // Broadcast updated online list to everyone
    io.emit("online_users", Array.from(onlineUsers.keys()));

    // ─── Send a message ───
    socket.on("send_message", async ({ receiverId, message }) => {
      try {
        if (!receiverId || !message?.trim()) {
          return socket.emit("error", { message: "Invalid payload" });
        }

        const saved = await Message.create({
          senderId: userId, // ← from socket.user, not from client
          receiverId,
          message: message.trim(),
        });

        // Send to receiver if online
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("receive_message", saved);
        }

        // Echo back to sender so their UI updates
        socket.emit("message_sent", saved);
      } catch (err) {
        console.error(err);
        socket.emit("error", { message: "Failed to send message" });
      }
    });

    // ─── Fetch chat history with another user ───
    socket.on("get_messages", async ({ otherUserId }) => {
      try {
        const messages = await Message.findAll({
          where: {
            [Op.or]: [
              { senderId: userId, receiverId: otherUserId },
              { senderId: otherUserId, receiverId: userId },
            ],
          },
          order: [["createdAt", "ASC"]],
        });
        socket.emit("message_history", messages);
      } catch (err) {
        console.error(err);
        socket.emit("error", { message: "Failed to load messages" });
      }
    });

    // ─── Disconnect ───
    socket.on("disconnect", () => {
      onlineUsers.delete(userId);
      io.emit("online_users", Array.from(onlineUsers.keys()));
      console.log(`❌ User ${userId} disconnected`);
    });
  });
};

module.exports = chatSocket;
