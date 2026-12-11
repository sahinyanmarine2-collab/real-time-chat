const express = require("express");
const cors = require("cors");
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const chatRoutes = require("./routes/chatRoutes");
const messageRoutes = require("./routes/messageRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Հիմնական middleware-ներ
app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true }));

// Ստուգողական route (Health check)
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Real-Time Chat API is running"
    });
});

// API Routes
app.use("/api/messages", messageRoutes);
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/chats", chatRoutes);

// Սխալների կենտրոնացված մշակում (միշտ ամենավերջում)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
