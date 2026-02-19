const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            // We need a client secret for backend flow. 
            // Since User provided only client ID before (for frontend flow), 
            // I will assume they need to obtain a Client Secret from Google Console.
            // For now, I'll put a placeholder and notify them.
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: '/api/auth/google/callback',
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                // Check if user already exists
                let user = await User.findOne({ email: profile.emails[0].value });

                if (user) {
                    // Update googleId if missing
                    if (!user.googleId) {
                        user.googleId = profile.id;
                        if (!user.avatar) user.avatar = profile.photos[0].value;
                        await user.save();
                    }
                    return done(null, user);
                }

                // Create new user
                user = await User.create({
                    name: profile.displayName,
                    email: profile.emails[0].value,
                    password: Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8), // Dummy password
                    googleId: profile.id,
                    avatar: profile.photos[0].value,
                });
                return done(null, user);

            } catch (error) {
                return done(error, null);
            }
        }
    )
);

// We won't use session serialization because we are using JWTs
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));
