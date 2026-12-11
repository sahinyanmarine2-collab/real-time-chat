const Message = require("../models/Message");
const Chat = require("../models/Chat");
const User = require("../models/User");

// @desc    Ուղարկել նոր հաղորդագրություն կոնկրետ չաթում
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res, next) => {
    try {
        const { content, chatId, messageType, audioData, audioDuration } = req.body;

        const isAudio = messageType === "audio" && Boolean(audioData);
        if ((!isAudio && (!content || !content.trim())) || !chatId) {
            res.status(400);
            throw new Error("content and chatId are required");
        }

        const chat = await Chat.findById(chatId);
        if (!chat) {
            res.status(404);
            throw new Error("Chat not found");
        }

        const isParticipant = chat.participants.some(
            (id) => id.toString() === req.user._id.toString()
        );

        if (!isParticipant) {
            res.status(403);
            throw new Error("You are not a participant of this chat");
        }

        let message = await Message.create({
            sender: req.user._id,
            messageType: isAudio ? "audio" : "text",
            content: (content && content.trim()) || (isAudio ? "🎤 Ձայնային հաղորդագրություն" : ""),
            audioData: isAudio ? audioData : "",
            audioDuration: isAudio ? Number(audioDuration) || 0 : 0,
            chat: chatId,
            readBy: [req.user._id],
            deletedFor: []
        });

        message = await message.populate("sender", "username email avatar");
        message = await message.populate("chat");
        message = await User.populate(message, {
            path: "chat.participants",
            select: "username email avatar isOnline lastSeen"
        });

        await Chat.findByIdAndUpdate(chatId, {
            latestMessage: message._id
        });

        const io = req.app.get("io");
        if (io) {
            message.chat.participants.forEach((participant) => {
                const participantId = participant._id.toString();
                if (participantId !== req.user._id.toString()) {
                    io.to(participantId).emit("message_received", message);
                }
            });
        }

        res.status(201).json({
            success: true,
            data: message
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Ստանալ կոնկրետ չաթի բոլոր հաղորդագրությունները
// @route   GET /api/messages/:chatId
// @access  Private
const fetchMessages = async (req, res, next) => {
    try {
        const { chatId } = req.params;

        const chat = await Chat.findById(chatId);
        if (!chat) {
            res.status(404);
            throw new Error("Chat not found");
        }

        const isParticipant = chat.participants.some(
            (id) => id.toString() === req.user._id.toString()
        );

        if (!isParticipant) {
            res.status(403);
            throw new Error("You are not a participant of this chat");
        }

        const messages = await Message.find({ chat: chatId })
            .populate("sender", "username email avatar")
            .populate("chat")
            .sort({ createdAt: 1 });

        res.status(200).json({
            success: true,
            count: messages.length,
            data: messages
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Ջնջել հաղորդագրությունը (երկու կողմից)
// @route   DELETE /api/messages/:messageId
// @access  Private
const deleteMessage = async (req, res, next) => {
    try {
        const { messageId } = req.params;

        const message = await Message.findById(messageId);
        if (!message) {
            res.status(404);
            throw new Error("Message not found");
        }

        if (message.sender.toString() !== req.user._id.toString()) {
            res.status(403);
            throw new Error("You can only delete your own messages");
        }

        const chatId = message.chat.toString();
        await Message.findByIdAndDelete(messageId);

        const nextLatest = await Message.findOne({ chat: chatId }).sort({ createdAt: -1 });
        await Chat.findByIdAndUpdate(chatId, {
            latestMessage: nextLatest ? nextLatest._id : null
        });

        const chat = await Chat.findById(chatId);
        const io = req.app.get("io");
        if (io && chat) {
            chat.participants.forEach((participantId) => {
                const targetId = participantId.toString();
                if (targetId !== req.user._id.toString()) {
                    io.to(targetId).emit("message_deleted", {
                        messageId,
                        chatId
                    });
                }
            });
        }

        res.status(200).json({
            success: true,
            messageId,
            chatId
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    sendMessage,
    fetchMessages,
    deleteMessage
};
