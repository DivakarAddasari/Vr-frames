const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const userModel = require('../models/userModel');
const { AppError } = require('../middleware/errorHandler');
const { isNonEmptyString, isValidEmail, isValidPhone } = require('../middleware/validate');

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

async function register(req, res, next) {
  try {
    const { fullName, email, password, phone } = req.body || {};

    if (!isNonEmptyString(fullName, 2, 120)) {
      throw new AppError('Please enter your full name (at least 2 characters).', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }
    if (!isValidPhone(phone)) {
      throw new AppError('Please provide a valid phone number.', 400);
    }

    const existing = await userModel.findByEmail(email);
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await userModel.create({ fullName, email, passwordHash, phone, role: 'customer' });
    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: { token, user },
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      throw new AppError('Please provide both a valid email and password.', 400);
    }

    const userRecord = await userModel.findByEmail(email);
    if (!userRecord) {
      throw new AppError('Invalid email or password.', 401);
    }

    const passwordMatch = await bcrypt.compare(password, userRecord.password_hash);
    if (!passwordMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const { password_hash: _removed, ...user } = userRecord;
    const token = signToken(user);

    return res.json({
      success: true,
      message: 'Login successful.',
      data: { token, user },
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res) {
  return res.json({
    success: true,
    data: { user: req.user },
  });
}

async function updateProfile(req, res, next) {
  try {
    const { fullName, phone, address, city, state, postalCode } = req.body || {};

    if (!isNonEmptyString(fullName, 2, 120)) {
      throw new AppError('Full name must be at least 2 characters.', 400);
    }
    if (!isValidPhone(phone)) {
      throw new AppError('Please enter a valid phone number.', 400);
    }

    const updated = await userModel.updateProfile(req.user.id, {
      fullName,
      phone,
      address,
      city,
      state,
      postalCode,
    });

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user: updated },
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      throw new AppError('Provide your current password and a new password (min 6 characters).', 400);
    }

    const record = await userModel.findByIdWithPassword(req.user.id);
    const match = await bcrypt.compare(currentPassword, record.password_hash);
    if (!match) {
      throw new AppError('Current password is incorrect.', 401);
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await userModel.updatePassword(req.user.id, newHash);

    return res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, getMe, updateProfile, changePassword };
