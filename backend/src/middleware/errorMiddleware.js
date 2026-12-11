// Գոյություն չունեցող URL-ների մշակում (404)
const notFound = (req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.originalUrl}`
    });
};

// Սխալների կենտրոնացված մշակում
const errorHandler = (err, req, res, next) => {
    console.error("Server Error:", err.message);

    // Եթե հաճախորդը սխալ/դատարկ JSON է ուղարկել
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON format in request body"
        });
    }

    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal server error"
    });
};

module.exports = { notFound, errorHandler };
