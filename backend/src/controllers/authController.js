import jwt from 'jsonwebtoken';
import { registerUser, authenticateUser } from '../services/userService.js';
import { INITIAL_VIRTUAL_CASH } from '../config/currency.js';

// Helper to generate JWT
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'super_secret_jwt_token_key_for_stock_broker_123!',
    { expiresIn: '30d' }
  );
};

// Normalize user document for API responses (handles Mongoose Map holdings)
const formatUserResponse = (user, token = null) => {
  const holdings = user.holdings instanceof Map
    ? Object.fromEntries(user.holdings)
    : (user.holdings || {});

  const response = {
    _id: user._id,
    email: user.email,
    cash: user.cash ?? INITIAL_VIRTUAL_CASH,
    subscriptions: user.subscriptions || [],
    holdings,
    alerts: user.alerts || [],
    activities: user.activities || [],
    trades: user.trades || [],
  };

  if (token) {
    response.token = token;
  }

  return response;
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await registerUser(email, password);

    res.status(201).json(formatUserResponse(user, generateToken(user._id)));
  } catch (error) {
    if (error.message === 'User already exists') {
      res.status(400).json({ message: error.message });
    } else {
      next(error);
    }
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await authenticateUser(email, password);

    res.json(formatUserResponse(user, generateToken(user._id)));
  } catch (error) {
    if (error.message === 'Invalid email or password') {
      res.status(401).json({ message: error.message });
    } else {
      next(error);
    }
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    res.json(formatUserResponse(req.user));
  } catch (error) {
    next(error);
  }
};
