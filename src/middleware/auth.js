const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');

/**
 * Protect middleware — verifies JWT and attaches req.user
 * Usage: router.get('/me', protect, getMe)
 */
const protect = async (req, res, next) => {
    try {
        // 1. Extract token from Authorization header
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'No token provided. Please log in.',
            });
        }

        const token = authHeader.split(' ')[1];

        // 2. Verify token
        let decoded;
        try {
            decoded = verifyToken(token);
        } catch (err) {
            return res.status(401).json({
                success: false,
                message: err.name === 'TokenExpiredError'
                    ? 'Session expired. Please log in again.'
                    : 'Invalid token. Please log in.',
            });
        }

        // 3. Find user in DB
        const user = await User.findById(decoded.id);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User no longer exists.',
            });
        }

        // 4. Attach user to request
        req.user = user;
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = { protect };
