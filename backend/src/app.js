const express = require("express");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Middleware՝ մուտքային JSON տվյալները կարդալու համար
app.use(express.json());

// Health check route
app.get("/", (req, res) => {
    res.send("Real-Time Chat Server is working!");
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

// Սխալների մշակման middleware-ներ
app.use(notFound);
app.use(errorHandler);

module.exports = app;
