const jwt = require("jsonwebtoken");
const User = require("../models/User");

const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d"
    });
};

const normalizePhone = (value = "") => String(value).replace(/\D+/g, "");

// @desc    Register a new user
// @route   POST /api/auth/register
const registerUser = async (req, res, next) => {
    try {
        const { username, email, password, bio, avatar, phone, phoneNumber } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Username, email, and password are required"
            });
        }

        const rawPhone = String(phone || phoneNumber || "").trim();
        const cleanPhone = normalizePhone(rawPhone);

        if (cleanPhone) {
            const existingPhoneUser = await User.findOne({ phone: cleanPhone });
            if (existingPhoneUser) {
                return res.status(409).json({
                    success: false,
                    message: "This phone number is already registered"
                });
            }
        }

        const user = await User.create({
            username,
            email,
            phone: cleanPhone || undefined,
            password,
            bio,
            avatar
        });

        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            token,
            data: {
                _id: user._id,
                username: user.username,
                email: user.email,
                phone: user.phone,
                avatar: user.avatar,
                bio: user.bio,
                isOnline: user.isOnline,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
const loginUser = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password"
            });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");

        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user._id);

        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            data: {
                _id: user._id,
                username: user.username,
                email: user.email,
                phone: user.phone,
                avatar: user.avatar,
                bio: user.bio,
                isOnline: user.isOnline,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current logged-in user profile
// @route   GET /api/auth/me
const getMe = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            data: req.user
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    registerUser,
    loginUser,
    getMe
};
