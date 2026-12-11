// Գոյություն չունեցող URL-ների մշակում (404)
const notFound = (req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.originalUrl}`
    });
};

// Սխալների կենտրոնացված մշակում
const errorHandler = (err, req, res, next) => {
    console.error("Server Error:", err);

    // Սխալ կամ դատարկ JSON body
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON format in request body"
        });
    }

    // MongoDB Duplicate Key սխալ (օրինակ՝ unique դաշտի կրկնություն)
    if (err.code === 11000) {
        const duplicatedField = Object.keys(err.keyPattern || {})[0] || "field";
        return res.status(409).json({
            success: false,
            message: `A user with that ${duplicatedField} already exists`
        });
    }

    // Mongoose Validation սխալ
    if (err.name === "ValidationError") {
        const messages = Object.values(err.errors).map((val) => val.message);
        return res.status(400).json({
            success: false,
            message: messages.join(", ")
        });
    }

    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal server error"
    });
};

module.exports = { notFound, errorHandler };
