const fs = require("fs").promises;
const path = require("path");

// Քանի որ գտնվում ենք src/controllers-ում, 2 մակարդակ վերև ենք բարձրանում (../../)՝ users.json-ին հասնելու համար
const usersFilePath = path.join(__dirname, "../../users.json");

// Օժանդակ ֆունկցիաներ՝ ֆայլից կարդալու և գրելու կրկնվող կոդը կրճատելու համար
const readUsersFile = async () => {
    const data = await fs.readFile(usersFilePath, "utf-8");
    return JSON.parse(data);
};

const writeUsersFile = async (users) => {
    await fs.writeFile(usersFilePath, JSON.stringify(users, null, 4), "utf-8");
};

// @desc    Get all users
// @route   GET /api/users
const getAllUsers = async (req, res, next) => {
    try {
        const users = await readUsersFile();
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
        const userId = parseInt(req.params.id, 10);

        if (isNaN(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ID format. ID must be a number"
            });
        }

        const users = await readUsersFile();
        const user = users.find((u) => u.id === userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: `User with ID ${userId} not found`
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
        const { username, email } = req.body;

        if (!username || !email) {
            return res.status(400).json({
                success: false,
                message: "Username and email are required"
            });
        }

        const users = await readUsersFile();

        const emailExists = users.some(
            (u) => u.email.toLowerCase() === email.trim().toLowerCase()
        );

        if (emailExists) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists"
            });
        }

        const newId = users.length > 0 ? users[users.length - 1].id + 1 : 1;

        const newUser = {
            id: newId,
            username: username.trim(),
            email: email.trim().toLowerCase()
        };

        users.push(newUser);
        await writeUsersFile(users);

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
        const userId = parseInt(req.params.id, 10);

        if (isNaN(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ID format. ID must be a number"
            });
        }

        const { username, email } = req.body;

        if (!username && !email) {
            return res.status(400).json({
                success: false,
                message: "At least one field (username or email) is required to update"
            });
        }

        const users = await readUsersFile();
        const userIndex = users.findIndex((u) => u.id === userId);

        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: `User with ID ${userId} not found`
            });
        }

        if (email) {
            const normalizedEmail = email.trim().toLowerCase();
            const emailTakenByOther = users.some(
                (u) => u.email.toLowerCase() === normalizedEmail && u.id !== userId
            );

            if (emailTakenByOther) {
                return res.status(409).json({
                    success: false,
                    message: "Email is already in use by another user"
                });
            }

            users[userIndex].email = normalizedEmail;
        }

        if (username) {
            users[userIndex].username = username.trim();
        }

        await writeUsersFile(users);

        res.status(200).json({
            success: true,
            message: "User updated successfully",
            data: users[userIndex]
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete user by ID
// @route   DELETE /api/users/:id
const deleteUser = async (req, res, next) => {
    try {
        const userId = parseInt(req.params.id, 10);

        if (isNaN(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ID format. ID must be a number"
            });
        }

        const users = await readUsersFile();
        const userIndex = users.findIndex((u) => u.id === userId);

        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: `User with ID ${userId} not found`
            });
        }

        const [deletedUser] = users.splice(userIndex, 1);
        await writeUsersFile(users);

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
