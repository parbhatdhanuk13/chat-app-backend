const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, Message } = require("../models");
const { Op } = require("sequelize");
const isAuth = require("../middleware/auth");
const router = express.Router();


router.post("/register", async (req, res) => {
  try {
    const { email, password,username } = req.body;

    if (!email || !password || !username ) {
      return res
        .status(400)
        .json({ message: "ALl Fields are required!" });
    }

    // Find user
    const user = await User.findOne({ where: { email } });
    if (user) {
      return res.status(400).json({ message: "email already exist!" });
    }
   const hashedPassword = await bcrypt.hash(password, 12);
  const newUser=await User.create({email,username,password:hashedPassword})

    return res.json({
      message: "Register successfully!",
      user: { id: newUser.id, email: newUser.email, name: newUser.username },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // Find user
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Create token
    const token = jwt.sign(
      { id: user.id, email: user.email, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    // Send token in cookie
    res.cookie("token", token, {
      httpOnly: true, // not accessible from JS (prevents XSS theft)
      secure: process.env.NODE_ENV === "production", // HTTPS only in prod
      sameSite: "strict", // CSRF protection
      maxAge: 24 * 60 * 60 * 1000, // 1 day in ms
    });

    return res.json({
      message: "Login successful",
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out" });
});

router.get("/users", async (req, res) => {
  try {
    const users = await User.findAll({attributes: ["id","username"]});
    if (users.length === 0) {
      return res.json({ message: "No users exists!" });
    }
    return res.json(users);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});


module.exports = router;
