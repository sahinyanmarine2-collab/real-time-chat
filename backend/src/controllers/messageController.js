const Message = require("../models/Message");
const Chat = require("../models/Chat");
const User = require("../models/User");

// @desc    Ուղարկել նոր հաղորդագրություն կոնկրետ չաթում
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res, next) => {
    try {
        const { content, chatId } = req.body;

        if (!content || !content.trim() || !chatId) {
            res.status(400);
            throw new Error("content and chatId are required");
        }

        // Ստուգում ենք՝ արդյոք չաթը գոյություն ունի և օգտատերը դրա մասնակիցն է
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

        // Ստեղծում ենք հաղորդագրությունը բազայում
        let message = await Message.create({
            sender: req.user._id,
            content: content.trim(),
            chat: chatId,
            readBy: [req.user._id]
        });

        message = await message.populate("sender", "username email avatar");
        message = await message.populate("chat");
        message = await User.populate(message, {
            path: "chat.participants",
            select: "username email avatar isOnline lastSeen"
        });

        // Թարմացնում ենք չաթի վերջին հաղորդագրությունը
        await Chat.findByIdAndUpdate(chatId, {
            latestMessage: message._id
        });

        // Եթե Socket.IO-ն միացված է, ուղարկում ենք իրական ժամանակի ծանուցում չաթի մյուս մասնակիցներին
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

module.exports = {
    sendMessage,
    fetchMessages
};
