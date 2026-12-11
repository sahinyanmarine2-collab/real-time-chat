require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const app = require("./src/app");
const connectDB = require("./src/config/database");
const initializeSocket = require("./src/sockets/socketHandler");

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    await connectDB();

    // Ստեղծում ենք HTTP սերվեր Express app-ի հիման վրա
    const server = http.createServer(app);

    // Կցում ենք Socket.IO սերվերը
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"]
        }
    });

    // Պահում ենք io-ն app-ի մեջ, որպեսզի հետագայում REST controller-ներից էլ կարողանանք օգտագործել
    app.set("io", io);

    // Գործարկում ենք socket իրադարձությունները
    initializeSocket(io);

    server.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer();
