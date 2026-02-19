const { validationResult } = require('express-validator');
const User = require('../models/User');
const { signToken } = require('../utils/jwt');
const { OAuth2Client } = require('google-auth-library');
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ── Helper: send token response ───────────────────────────────────────────────
const sendTokenResponse = (res, statusCode, user) => {
    const token = signToken(user._id);
    res.status(statusCode).json({
        success: true,
        token,
        user: user.toSafeObject(),
    });
};

// ── Google Callback & Redirect ────────────────────────────────────────────────
const googleCallback = async (req, res) => {
    try {
        const user = req.user; // Passport attaches user here
        const token = signToken(user._id);

        // Redirect deep link to app with token
        // Use a standard redirect or an HTML page with JS for better compatibility
        const deepLink = `officedaybot://auth?token=${token}`;

        // Simple 302 redirect (easiest, usually works if Chrome handles deep links)
        // Or render a success page that says "Redirecting..."
        res.redirect(deepLink);
    } catch (error) {
        console.error('Google Callback Error:', error);
        res.redirect('/login-failed');
    }
};

// ── Helper: format validation errors ─────────────────────────────────────────
const handleValidationErrors = (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: errors.array()[0].msg,
            errors: errors.array(),
        });
    }
    return null;
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const register = async (req, res) => {
    try {
        // Validate inputs
        const validationError = handleValidationErrors(req, res);
        if (validationError) return;

        const { name, email, password } = req.body;

        // Check if email already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.',
            });
        }

        // Create user (password is hashed by pre-save hook in User model)
        const user = await User.create({ name, email, password });

        sendTokenResponse(res, 201, user);
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ success: false, message: 'Server error. Please try again.' });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/login
// @desc    Login with email and password
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const login = async (req, res) => {
    try {
        // Validate inputs
        const validationError = handleValidationErrors(req, res);
        if (validationError) return;

        const { email, password } = req.body;

        // Find user and include password field (it's excluded by default with select: false)
        const user = await User.findOne({ email }).select('+password');
        if (!user || !user.password) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.',
            });
        }

        // Compare password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.',
            });
        }

        sendTokenResponse(res, 200, user);
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Server error. Please try again.' });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/google
// @desc    Google OAuth - Verify ID token and login/register user
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const googleAuth = async (req, res) => {
    try {
        const { idToken } = req.body;

        if (!idToken) {
            return res.status(400).json({
                success: false,
                message: 'Google ID Token is required.',
            });
        }

        // 1. Verify the ID token with Google
        const ticket = await client.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const { name, email, picture, sub: googleId } = ticket.getPayload();

        // 2. Check if user exists
        let user = await User.findOne({ email });

        if (user) {
            // Update existing user with Google info if missing
            if (!user.googleId) {
                user.googleId = googleId;
                if (!user.avatar) user.avatar = picture;
                await user.save();
            }
        } else {
            // Create new user
            // Note: password is required in schema but not for Google users.
            // We set a random dummy password that they won't know (or need).
            user = await User.create({
                name,
                email,
                password: Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8),
                googleId,
                avatar: picture,
            });
        }

        sendTokenResponse(res, 200, user);

    } catch (error) {
        console.error('Google Auth error:', error);
        res.status(401).json({
            success: false,
            message: 'Invalid Google Token.',
        });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/auth/me
// @desc    Get currently authenticated user
// @access  Private (requires JWT)
// ─────────────────────────────────────────────────────────────────────────────
const getMe = async (req, res) => {
    try {
        // req.user is attached by the protect middleware
        res.status(200).json({
            success: true,
            user: req.user.toSafeObject(),
        });
    } catch (error) {
        console.error('GetMe error:', error);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

module.exports = { register, login, googleAuth, googleCallback, getMe };
