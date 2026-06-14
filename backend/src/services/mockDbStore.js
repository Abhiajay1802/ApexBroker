// In-memory data store for fallback mock mode
import bcrypt from 'bcryptjs';
import { INITIAL_VIRTUAL_CASH } from '../config/currency.js';

export const mockUsers = new Map(); // email -> userObject
export const mockUsersById = new Map(); // id -> userObject

export const INITIAL_STOCKS = [
  {
    symbol: 'GOOG',
    name: 'Alphabet Inc.',
    price: 14110.00,
    change: 0.00,
    changePercent: 0.00,
    open: 14068.50,
    high: 14209.60,
    low: 14010.40,
  },
  {
    symbol: 'TSLA',
    name: 'Tesla Inc.',
    price: 14940.00,
    change: 0.00,
    changePercent: 0.00,
    open: 14848.70,
    high: 15147.50,
    low: 14641.20,
  },
  {
    symbol: 'AMZN',
    name: 'Amazon.com Inc.',
    price: 15355.00,
    change: 0.00,
    changePercent: 0.00,
    open: 15288.60,
    high: 15504.40,
    low: 15197.30,
  },
  {
    symbol: 'META',
    name: 'Meta Platforms Inc.',
    price: 39010.00,
    change: 0.00,
    changePercent: 0.00,
    open: 38885.50,
    high: 39425.00,
    low: 38611.60,
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    price: 74700.00,
    change: 0.00,
    changePercent: 0.00,
    open: 74285.00,
    high: 75945.00,
    low: 73704.00,
  }
];

export const mockStocks = new Map(
  INITIAL_STOCKS.map(stock => [stock.symbol, { ...stock }])
);

// Helper to create mock user
export const createMockUser = async (email, password) => {
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);
  const id = `mock_user_${Math.random().toString(36).substr(2, 9)}`;
  
  const newUser = {
    _id: id,
    email: email.toLowerCase(),
    password: hashedPassword,
    cash: INITIAL_VIRTUAL_CASH,
    subscriptions: ['TSLA', 'NVDA'],
    holdings: {
      'TSLA': 10,
      'NVDA': 5,
    },
    alerts: [
      {
        _id: `mock_alert_${Math.random().toString(36).substr(2, 9)}`,
        symbol: 'TSLA',
        targetPrice: 16600.00,
        condition: '>=',
        isActive: true,
        isTriggered: false,
        createdAt: new Date(),
      },
      {
        _id: `mock_alert_${Math.random().toString(36).substr(2, 9)}`,
        symbol: 'NVDA',
        targetPrice: 66400.00,
        condition: '<=',
        isActive: true,
        isTriggered: false,
        createdAt: new Date(),
      }
    ],
    activities: [
      {
        _id: `mock_act_${Math.random().toString(36).substr(2, 9)}`,
        type: 'AUTH',
        description: 'Account successfully registered and secured.',
        timestamp: new Date(Date.now() - 600000),
      },
      {
        _id: `mock_act_${Math.random().toString(36).substr(2, 9)}`,
        type: 'AUTH',
        description: 'Session login authentication successful.',
        timestamp: new Date(),
      }
    ],
    trades: [
      {
        _id: `mock_trade_${Math.random().toString(36).substr(2, 9)}`,
        symbol: 'TSLA',
        type: 'BUY',
        quantity: 10,
        price: 14940.00,
        timestamp: new Date(Date.now() - 500000),
      },
      {
        _id: `mock_trade_${Math.random().toString(36).substr(2, 9)}`,
        symbol: 'NVDA',
        type: 'BUY',
        quantity: 5,
        price: 74700.00,
        timestamp: new Date(Date.now() - 400000),
      }
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  mockUsers.set(newUser.email, newUser);
  mockUsersById.set(newUser._id, newUser);
  return newUser;
};
