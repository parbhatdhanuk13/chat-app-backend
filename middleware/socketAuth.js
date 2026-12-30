// middleware/socketAuth.js
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");
dotenv.config();

const socketAuth = (socket, next) => {
  try {
    const cookie = socket.handshake.headers.cookie;
    const token = cookie
      ?.split("; ")
      .find((c) => c.startsWith("token="))
      ?.split("=")[1];
    if (!token) {
      return next(new Error("No token provided"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded;
    next();
  } catch (err) {
    next(new Error("Invalid token"));
  }
};

module.exports = socketAuth;
