const express = require('express');
const bcrypt = require('bcryptjs');
const { getMe } = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { User } = require('../models/User.model');
const { getEnv } = require('../config/env');
const { sendSuccess } = require('../utils/apiResponse');
const { AppError } = require('../utils/AppError');

const router = express.Router();

// Alias of GET /api/auth/me for user profile retrieval
router.get('/me', requireAuth, getMe);

// Update own profile name or password from Settings tab (#prefs)
router.put('/me', requireAuth, async (req, res, next) => {
  try {
    const userDoc = await User.findById(req.user.userId).select('+passwordHash');
    if (!userDoc) {
      return next(new AppError('User account not found.', 404, 'USER_NOT_FOUND'));
    }

    if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
      userDoc.name = req.body.name.trim().slice(0, 120);
    }

    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0) {
      if (req.body.newPassword.length < 6) {
        return next(new AppError('New password must be at least 6 characters.', 400, 'VALIDATION_ERROR'));
      }
      const { bcryptSaltRounds } = getEnv();
      userDoc.passwordHash = await bcrypt.hash(req.body.newPassword, bcryptSaltRounds);
    }

    await userDoc.save();
    return sendSuccess(res, 200, 'Profile settings updated in MongoDB Atlas', {
      user: userDoc.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
