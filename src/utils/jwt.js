const jwt = require('jsonwebtoken');

/**
 * Signs a JWT token for the given userId.
 * @param {string} userId - MongoDB ObjectId as string
 * @returns {string} signed JWT token
 */
const signToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    });
};

/**
 * Verifies a JWT token and returns the decoded payload.
 * @param {string} token
 * @returns {{ id: string, iat: number, exp: number }}
 */
const verifyToken = (token) => {
    return jwt.verify(token, process.env.JWT_SECRET);
};

module.exports = { signToken, verifyToken };
