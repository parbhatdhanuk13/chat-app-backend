const express = require("express");
const http = require("http");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require('cookie-parser');
const { connectToDatabase } = require("./db/database");
const path = require("path");
const { Server } = require('socket.io');
const chatSocket =require('./sockets/chat')
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const corsOptions = {
  origin: "http://localhost:5173",
  credentials: true,
};

app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());


app.use("/api", require("./routes/routes"));


app.use(express.static(path.join(__dirname, "../Frontend/dist")));

const server = http.createServer(app);

const io = new Server(server, {
  cors: corsOptions,
});

chatSocket(io);

const startServer = async () => {
  try {
    await connectToDatabase();
    server.listen(PORT, "0.0.0.0", () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Error starting the server:", error);
    process.exit(1);
  }
};

startServer();