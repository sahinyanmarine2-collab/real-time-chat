const express = require("express");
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
app.use("/api/users", userRoutes);

// Սխալների մշակման middleware-ներ (միշտ գրվում են route-երից հետո)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
