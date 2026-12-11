const express = require("express");
const router = express.Router();
const {
    sendMessage,
    fetchMessages
} = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");

router.post("/", protect, sendMessage);
router.get("/:chatId", protect, fetchMessages);

module.exports = router;
