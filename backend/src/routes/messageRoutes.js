const express = require("express");
const router = express.Router();
const {
    sendMessage,
    fetchMessages,
    deleteMessage
} = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");

router.post("/", protect, sendMessage);
router.get("/:chatId", protect, fetchMessages);
router.delete("/:messageId", protect, deleteMessage);

module.exports = router;
