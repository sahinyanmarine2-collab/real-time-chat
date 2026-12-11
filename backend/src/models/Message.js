const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        messageType: {
            type: String,
            enum: ["text", "audio"],
            default: "text"
        },
        content: {
            type: String,
            trim: true,
            required: [true, "Message content cannot be empty"]
        },
        audioData: {
            type: String,
            default: ""
        },
        audioDuration: {
            type: Number,
            default: 0
        },
        chat: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Chat",
            required: true
        },
        readBy: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        deletedFor: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ]
    },
    {
        timestamps: true
    }
);

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
