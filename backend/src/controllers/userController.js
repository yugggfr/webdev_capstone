import bcrypt from 'bcrypt';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';

const ALLOWED_ROLES = ['admin', 'instructor', 'student'];

export const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const { role, search } = req.query;

  const filter = {};
  if (role && ALLOWED_ROLES.includes(role)) {
    filter.role = role;
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const total = await User.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const users = await User.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({
    users,
    page,
    limit,
    total,
    totalPages
  });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'student', isActive = true } = req.body;

  if (!name || !email || !password) {
    const error = new Error('Name, email, and password are required');
    error.statusCode = 400;
    throw error;
  }

  if (!ALLOWED_ROLES.includes(role)) {
    const error = new Error('Invalid user role');
    error.statusCode = 400;
    throw error;
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  const created = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password: hashedPassword,
    role,
    isActive: Boolean(isActive)
  });

  const user = await User.findById(created._id);
  res.status(201).json({ user });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, role, isActive, password } = req.body;

  const user = await User.findById(id);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  const isSelf = user._id.toString() === req.user._id.toString();

  if (isSelf && role && role !== 'admin') {
    const error = new Error('You cannot demote your own admin account');
    error.statusCode = 400;
    throw error;
  }

  if (isSelf && isActive === false) {
    const error = new Error('You cannot deactivate your own account');
    error.statusCode = 400;
    throw error;
  }

  if (role && !ALLOWED_ROLES.includes(role)) {
    const error = new Error('Invalid user role');
    error.statusCode = 400;
    throw error;
  }

  if (name !== undefined) user.name = name.trim();
  if (email !== undefined) user.email = email.toLowerCase().trim();
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = Boolean(isActive);

  if (password && password.trim()) {
    if (password.length < 6) {
      const error = new Error('Password must be at least 6 characters long');
      error.statusCode = 400;
      throw error;
    }
    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
    user.password = await bcrypt.hash(password, saltRounds);
  }

  await user.save();
  const updated = await User.findById(user._id);
  res.json({ user: updated });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  if (typeof isActive !== 'boolean') {
    const error = new Error('isActive boolean is required');
    error.statusCode = 400;
    throw error;
  }

  const user = await User.findById(id);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  if (user._id.toString() === req.user._id.toString() && !isActive) {
    const error = new Error('You cannot deactivate your own account');
    error.statusCode = 400;
    throw error;
  }

  user.isActive = isActive;
  await user.save();

  res.json({ user });
});
