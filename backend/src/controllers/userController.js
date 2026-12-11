const mongoose = require("mongoose");
const User = require("../models/User");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
const normalizePhone = (value = "") => String(value).replace(/\D+/g, "");
const escapeRegex = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// @desc    Get all users (with optional search by username, email, or phone)
// @route   GET /api/users
const getAllUsers = async (req, res, next) => {
    try {
        const rawSearch = String(req.query.search || "").trim();
        let filter = {};

        if (rawSearch) {
            const safeRegex = new RegExp(escapeRegex(rawSearch), "i");
            const digits = normalizePhone(rawSearch);

            const conditions = [
                { username: safeRegex },
                { email: safeRegex },
                { phone: safeRegex }
            ];

            if (digits.length >= 3) {
                conditions.push({ phone: new RegExp(escapeRegex(digits), "i") });
            }

            filter = { $or: conditions };
        }

        const users = await User.find(filter).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: users.length,
            data: users
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single user by ID
// @route   GET /api/users/:id
const getUserById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID format"
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: `User with ID ${id} not found`
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create new user
// @route   POST /api/users
const createUser = async (req, res, next) => {
    try {
        const { username, email, phone, phoneNumber, bio, avatar } = req.body;

        if (!username || !email) {
            return res.status(400).json({
                success: false,
                message: "Username and email are required"
            });
        }

        const newUser = await User.create({
            username,
            email,
            phone: normalizePhone(phone || phoneNumber || ""),
            bio,
            avatar
        });

        res.status(201).json({
            success: true,
            message: "User created successfully",
            data: newUser
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update user by ID
// @route   PUT /api/users/:id
const updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID format"
            });
        }

        const { username, email, phone, phoneNumber, bio, avatar } = req.body;

        const updates = {};
        if (username !== undefined) updates.username = username;
        if (email !== undefined) updates.email = email;
        if (phone !== undefined || phoneNumber !== undefined) {
            updates.phone = normalizePhone(phone !== undefined ? phone : phoneNumber);
        }
        if (bio !== undefined) updates.bio = bio;
        if (avatar !== undefined) updates.avatar = avatar;

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required to update"
            });
        }

        const updatedUser = await User.findByIdAndUpdate(id, updates, {
            new: true,
            runValidators: true
        });

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: `User with ID ${id} not found`
            });
        }

        res.status(200).json({
            success: true,
            message: "User updated successfully",
            data: updatedUser
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete user by ID
// @route   DELETE /api/users/:id
const deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID format"
            });
        }

        const deletedUser = await User.findByIdAndDelete(id);

        if (!deletedUser) {
            return res.status(404).json({
                success: false,
                message: `User with ID ${id} not found`
            });
        }

        res.status(200).json({
            success: true,
            message: "User deleted successfully",
            data: deletedUser
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser
};
