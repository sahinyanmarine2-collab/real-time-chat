const Chat = require("../models/Chat");
const User = require("../models/User");

// @desc    Ստեղծել կամ գտնել 1-ը 1-ի դեմ չաթ երկու օգտատիրոջ միջև
// @route   POST /api/chats
// @access  Private
const accessChat = async (req, res, next) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            res.status(400);
            throw new Error("userId is required to access or create a chat");
        }

        if (userId === req.user._id.toString()) {
            res.status(400);
            throw new Error("You cannot create a chat with yourself");
        }

        const targetUser = await User.findById(userId);
        if (!targetUser) {
            res.status(404);
            throw new Error("Target user not found");
        }

        // Ստուգում ենք՝ արդյոք այս երկու օգտատերերի միջև արդեն կա 1-ը 1-ի դեմ չաթ
        let existingChat = await Chat.findOne({
            isGroupChat: false,
            $and: [
                { participants: { $elemMatch: { $eq: req.user._id } } },
                { participants: { $elemMatch: { $eq: userId } } }
            ]
        })
            .populate("participants", "-password")
            .populate("latestMessage");

        existingChat = await User.populate(existingChat, {
            path: "latestMessage.sender",
            select: "username email avatar"
        });

        if (existingChat) {
            return res.status(200).json({
                success: true,
                data: existingChat
            });
        }

        // Եթե չկա, ստեղծում ենք նոր անձնական չաթ
        const createdChat = await Chat.create({
            chatName: "sender",
            isGroupChat: false,
            participants: [req.user._id, userId]
        });

        const fullChat = await Chat.findById(createdChat._id).populate(
            "participants",
            "-password"
        );

        res.status(201).json({
            success: true,
            data: fullChat
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Ստանալ մուտք գործած օգտատիրոջ բոլոր չաթերը
// @route   GET /api/chats
// @access  Private
const fetchChats = async (req, res, next) => {
    try {
        let chats = await Chat.find({
            participants: { $elemMatch: { $eq: req.user._id } }
        })
            .populate("participants", "-password")
            .populate("groupAdmin", "-password")
            .populate("latestMessage")
            .sort({ updatedAt: -1 });

        chats = await User.populate(chats, {
            path: "latestMessage.sender",
            select: "username email avatar"
        });

        res.status(200).json({
            success: true,
            count: chats.length,
            data: chats
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Ստեղծել խմբային չաթ
// @route   POST /api/chats/group
// @access  Private
const createGroupChat = async (req, res, next) => {
    try {
        const { chatName, participants } = req.body;

        if (!chatName || !participants) {
            res.status(400);
            throw new Error("chatName and participants are required");
        }

        if (!Array.isArray(participants) || participants.length < 2) {
            res.status(400);
            throw new Error("At least 2 other participants are required for a group chat");
        }

        // Ավելացնում ենք նաև խմբի ստեղծողին մասնակիցների մեջ (առանց կրկնությունների)
        const uniqueParticipants = [...new Set([...participants, req.user._id.toString()])];

        const groupChat = await Chat.create({
            chatName,
            participants: uniqueParticipants,
            isGroupChat: true,
            groupAdmin: req.user._id
        });

        const fullGroupChat = await Chat.findById(groupChat._id)
            .populate("participants", "-password")
            .populate("groupAdmin", "-password");

        res.status(201).json({
            success: true,
            data: fullGroupChat
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    accessChat,
    fetchChats,
    createGroupChat
};
