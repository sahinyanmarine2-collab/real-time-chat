const express = require("express");
const router = express.Router();
const {
    accessChat,
    fetchChats,
    createGroupChat
} = require("../controllers/chatController");
const { protect } = require("../middleware/authMiddleware");

router.route("/").post(protect, accessChat).get(protect, fetchChats);
router.post("/group", protect, createGroupChat);

module.exports = router;
