const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
    try {
        let token;

        // Ստուգում ենք Authorization header-ը՝ "Bearer <token>" ձևաչափով
        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, no token provided"
            });
        }

        // Ստուգում ենք token-ի ստորագրությունը և ժամկետը
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Գտնում ենք օգտատիրոջը բազայում և կցում req.user-ին
        const currentUser = await User.findById(decoded.id);

        if (!currentUser) {
            return res.status(401).json({
                success: false,
                message: "User belonging to this token no longer exists"
            });
        }

        req.user = currentUser;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Not authorized, invalid or expired token"
        });
    }
};

module.exports = { protect };
