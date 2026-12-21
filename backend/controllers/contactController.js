const contactModel = require('../models/contactModel');
const { AppError } = require('../middleware/errorHandler');
const { isNonEmptyString, isValidEmail, isValidPhone, isPositiveInt } = require('../middleware/validate');

async function submitMessage(req, res, next) {
  try {
    const { name, email, phone, subject, message } = req.body || {};

    if (!isNonEmptyString(name, 2, 120)) {
      throw new AppError('Please enter your name (at least 2 characters).', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (!isValidPhone(phone)) {
      throw new AppError('Please provide a valid phone number.', 400);
    }
    if (!isNonEmptyString(subject, 3, 180)) {
      throw new AppError('Subject must be at least 3 characters.', 400);
    }
    if (!isNonEmptyString(message, 10, 3000)) {
      throw new AppError('Message must be at least 10 characters.', 400);
    }

    const saved = await contactModel.create({ name, email, phone, subject, message });
    return res.status(201).json({
      success: true,
      message: 'Thank you! Your message has been received. Our concierge team will respond within 24 hours.',
      data: { message: saved },
    });
  } catch (err) {
    return next(err);
  }
}

async function listMessages(_req, res, next) {
  try {
    const messages = await contactModel.listAll();
    return res.json({ success: true, data: { messages } });
  } catch (err) {
    return next(err);
  }
}

async function updateMessageStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '').trim().toLowerCase();

    if (!isPositiveInt(id)) {
      throw new AppError('Invalid message ID.', 400);
    }
    if (!contactModel.ALLOWED_STATUSES.includes(status)) {
      throw new AppError('Status must be unread, read, or replied.', 400);
    }

    const updated = await contactModel.updateStatus(id, status);
    if (!updated) {
      throw new AppError('Message not found.', 404);
    }

    return res.json({
      success: true,
      message: 'Message status updated.',
      data: { message: updated },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteMessage(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!isPositiveInt(id)) {
      throw new AppError('Invalid message ID.', 400);
    }

    const deleted = await contactModel.remove(id);
    if (!deleted) {
      throw new AppError('Message not found.', 404);
    }

    return res.json({
      success: true,
      message: 'Message deleted.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { submitMessage, listMessages, updateMessageStatus, deleteMessage };
