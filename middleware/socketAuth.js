// middleware/socketAuth.js
const cookie = require("cookie");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");
dotenv.config();

const socketAuth = (socket, next) => {
  try {
    // socket.handshake.headers.cookie is a raw string like "token=abc; other=xyz"
    const cookies = cookie.parse(socket.handshake.headers.cookie || "");
    const token = cookies.token;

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
