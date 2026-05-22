const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');

/**
 * Middleware to verify the JWT token from the request header.
 * It decodes the token and attaches the full user object to the request.
 */
exports.protect = async (req, res, next) => {
    const token = req.header('x-auth-token');

    if (!token) {
        return res.status(401).json({ message: 'No token, authorization denied' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('🔑 Decoded token:', decoded);

        const db = req.db;
        const user = await db.collection('users').findOne({ _id: new ObjectId(decoded.user.id) });

        if (!user) {
            return res.status(401).json({ message: 'User not found, authorization denied' });
        }

        // Attach both the decoded token info and the full user object
        req.user = {
            id: decoded.user.id,
            role: decoded.user.role,
            ...user // Include all user fields from database
        };

        console.log('👤 Authenticated user:', req.user.id);
        next();
    } catch (err) {
        console.error('❌ Token verification error:', err);
        res.status(401).json({ message: 'Token is not valid' });
    }
};

/**
 * Middleware to check if the logged-in user has one of the required roles.
 * @param {...string} roles - The roles that are allowed to access the route.
 */
exports.checkRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Access denied. You do not have the required permissions.' });
        }
        next();
    };
};
