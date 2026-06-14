import { getAllStocks } from '../services/stockService.js';
import { updateSubscriptions, updateHoldings, simulateTrade, addPriceAlert, removePriceAlert, resetUserAccount } from '../services/userService.js';

// @desc    Get all available stocks
// @route   GET /api/stocks
// @access  Private
export const getStocks = async (req, res, next) => {
  try {
    const stocks = await getAllStocks();
    res.json(stocks);
  } catch (error) {
    next(error);
  }
};

// @desc    Update user subscriptions
// @route   PUT /api/stocks/subscriptions
// @access  Private
export const updateUserSubscriptionsRoute = async (req, res, next) => {
  try {
    const { subscriptions } = req.body;

    if (!Array.isArray(subscriptions)) {
      return res.status(400).json({ message: 'Subscriptions must be an array of stock symbols' });
    }

    const updatedUser = await updateSubscriptions(req.user._id, subscriptions);
    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
};

// @desc    Update stock holdings (shares count) - Legacy Endpoint
// @route   PUT /api/stocks/holdings
// @access  Private
export const updateUserHoldingsRoute = async (req, res, next) => {
  try {
    const { symbol, quantity } = req.body;

    if (!symbol) {
      return res.status(400).json({ message: 'Stock symbol is required' });
    }

    if (quantity === undefined || isNaN(quantity)) {
      return res.status(400).json({ message: 'Valid quantity is required' });
    }

    const updatedUser = await updateHoldings(req.user._id, symbol, quantity);
    res.json(updatedUser);
  } catch (error) {
    if (error.message === 'Unsupported stock symbol') {
      res.status(400).json({ message: error.message });
    } else {
      next(error);
    }
  }
};

// @desc    Simulate buying or selling a stock
// @route   POST /api/stocks/trade
// @access  Private
export const executeTradeRoute = async (req, res, next) => {
  try {
    const { symbol, type, quantity } = req.body;

    if (!symbol || !type || quantity === undefined) {
      return res.status(400).json({ message: 'Symbol, trade type (BUY/SELL), and quantity are required' });
    }

    const updatedUser = await simulateTrade(req.user._id, symbol, type, quantity);
    res.json(updatedUser);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Create a price alert
// @route   POST /api/stocks/alerts
// @access  Private
export const createAlertRoute = async (req, res, next) => {
  try {
    const { symbol, targetPrice, condition } = req.body;

    if (!symbol || targetPrice === undefined || !condition) {
      return res.status(400).json({ message: 'Symbol, target price, and trigger condition are required' });
    }

    const updatedUser = await addPriceAlert(req.user._id, symbol, targetPrice, condition);
    res.json(updatedUser);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Cancel a price alert
// @route   DELETE /api/stocks/alerts/:id
// @access  Private
export const deleteAlertRoute = async (req, res, next) => {
  try {
    const alertId = req.params.id;

    if (!alertId) {
      return res.status(400).json({ message: 'Alert ID parameter is required' });
    }

    const updatedUser = await removePriceAlert(req.user._id, alertId);
    res.json(updatedUser);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Reset virtual balance, holdings, and alert thresholds
// @route   POST /api/stocks/reset
// @access  Private
export const resetAccountRoute = async (req, res, next) => {
  try {
    const updatedUser = await resetUserAccount(req.user._id);
    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
};
