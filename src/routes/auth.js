const express = require('express');
const router = express.Router();

// Imports moved below
const { protect } = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../utils/validators');

const passport = require('passport');
const { register, login, googleAuth, googleCallback, getMe } = require('../controllers/authController');

// @route   GET /api/auth/google
// @desc    Redirect to Google for authentication
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

// @route   GET /api/auth/google/callback
// @desc    Google calls this back after login
router.get('/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: '/login-failed' }),
    googleCallback
);

// @route   POST /api/auth/register
router.post('/register', validateRegister, register);

// @route   POST /api/auth/login
router.post('/login', validateLogin, login);

// @route   POST /api/auth/google (Old Frontend Flow - Deprecated but kept if needed)
router.post('/google', googleAuth);

// @route   GET /api/auth/me  (protected)
router.get('/me', protect, getMe);

module.exports = router;
