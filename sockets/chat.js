// sockets/chat.js
const { Op } = require("sequelize");
const { Message } = require("../models");
const socketAuth = require("../middleware/socketAuth");

const chatSocket = (io) => {
  // Authentication middleware
  io.use(socketAuth);

  io.on("connection", (socket) => {
    
  // Create/join a private room for this user
  socket.join(`user_${socket.user.id}`);

    socket.on('message:send',async(data)=>{
      try {
        const{receiverId,message}=data;
        if(!receiverId||!message?.trim()){
          return socket.emit("message:error",{
            success:false,
            message:"Receiver ID and message are required!"
          })
        }
{}        const newMessage=await Message.create({
          senderId:socket.user.id,
          receiverId:data.receiverId,
          message:data.message
        })
        io.to(`user_${socket.user.id}`).to(`user_${data.receiverId}`) //add more to.() if more users
        .emit("message:receive",newMessage.message)
      } catch (error) {
        console.log("Error message",error)
        socket.emit("message:error",{
          success:false,
          message:"Internal Server Error",
        })
      }

    })
    
    // When user disconnects
    socket.on("disconnect", (reason) => {
      console.log("User disconnected:", socket.id);
      console.log("Reason:", reason);
    });

  });
};

module.exports = chatSocket;
