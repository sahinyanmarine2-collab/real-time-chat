const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Chat = require("../models/Chat");

const initializeSocket = (io) => {
    // Middleware՝ Socket.IO միացումը JWT token-ով ստուգելու համար
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token || socket.handshake.headers?.token;

            if (!token) {
                return next(new Error("Authentication error: No token provided"));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id);

            if (!user) {
                return next(new Error("Authentication error: User not found"));
            }

            socket.user = user;
            next();
        } catch (error) {
            next(new Error("Authentication error: Invalid token"));
        }
    });

    // Հիմնական միացման իրադարձությունը
    io.on("connection", async (socket) => {
        const userId = socket.user._id.toString();
        console.log(`Socket connected: ${socket.user.username} (${socket.id})`);

        // Յուրաքանչյուր օգտատիրոջ միացնում ենք իր անձնական room-ին (իր _id-ով)
        socket.join(userId);

        // Թարմացնում ենք օգտատիրոջ կարգավիճակը բազայում -> Online
        await User.findByIdAndUpdate(userId, { isOnline: true });
        io.emit("user_online", { userId, isOnline: true });

        // Երբ օգտատերը սկսում է գրել կոնկրետ չաթում
        socket.on("typing", async ({ chatId }) => {
            try {
                if (!chatId) return;

                const chat = await Chat.findById(chatId);
                if (!chat) return;

                const isParticipant = chat.participants.some(
                    (id) => id.toString() === userId
                );
                if (!isParticipant) return;

                chat.participants.forEach((participantId) => {
                    const targetId = participantId.toString();
                    if (targetId !== userId) {
                        io.to(targetId).emit("typing", {
                            chatId,
                            userId,
                            username: socket.user.username
                        });
                    }
                });
            } catch (error) {
                console.error("Typing event error:", error.message);
            }
        });

        // Երբ օգտատերը դադարում է գրել կոնկրետ չաթում
        socket.on("stop_typing", async ({ chatId }) => {
            try {
                if (!chatId) return;

                const chat = await Chat.findById(chatId);
                if (!chat) return;

                const isParticipant = chat.participants.some(
                    (id) => id.toString() === userId
                );
                if (!isParticipant) return;

                chat.participants.forEach((participantId) => {
                    const targetId = participantId.toString();
                    if (targetId !== userId) {
                        io.to(targetId).emit("stop_typing", {
                            chatId,
                            userId,
                            username: socket.user.username
                        });
                    }
                });
            } catch (error) {
                console.error("Stop typing event error:", error.message);
            }
        });

        // Տեսազանգի ազդանշաններ (WebRTC signaling)
        socket.on("call_user", ({ toUserId, offer }) => {
            if (!toUserId || !offer) return;
            io.to(toUserId.toString()).emit("call_user", {
                fromUserId: userId,
                fromName: socket.user.username || socket.user.email || "Օգտատեր",
                offer
            });
        });

        socket.on("accept_call", ({ toUserId, answer }) => {
            if (!toUserId || !answer) return;
            io.to(toUserId.toString()).emit("accept_call", {
                fromUserId: userId,
                answer
            });
        });

        socket.on("ice_candidate", ({ toUserId, candidate }) => {
            if (!toUserId || !candidate) return;
            io.to(toUserId.toString()).emit("ice_candidate", {
                fromUserId: userId,
                candidate
            });
        });

        socket.on("end_call", ({ toUserId }) => {
            if (!toUserId) return;
            io.to(toUserId.toString()).emit("end_call", {
                fromUserId: userId
            });
        });

        // Անջատման իրադարձությունը
        socket.on("disconnect", async () => {
            console.log(`Socket disconnected: ${socket.user.username} (${socket.id})`);

            const lastSeen = new Date();
            await User.findByIdAndUpdate(userId, {
                isOnline: false,
                lastSeen
            });

            io.emit("user_offline", { userId, isOnline: false, lastSeen });
        });
    });
};

module.exports = initializeSocket;
