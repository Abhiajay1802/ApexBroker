import User from '../models/User.js';
import { checkMockMode } from '../config/db.js';
import { mockUsers, mockUsersById, createMockUser } from './mockDbStore.js';
import { getAllStocks } from './stockService.js';
import { INITIAL_VIRTUAL_CASH, formatINR } from '../config/currency.js';
import bcrypt from 'bcryptjs';

export const registerUser = async (email, password) => {
  const normalizedEmail = email.toLowerCase().trim();
  
  if (checkMockMode()) {
    if (mockUsers.has(normalizedEmail)) {
      throw new Error('User already exists');
    }
    const user = await createMockUser(normalizedEmail, password);
    return user;
  } else {
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      throw new Error('User already exists');
    }
    const user = await User.create({ email: normalizedEmail, password });
    
    // Log registration activity
    user.activities.push({
      type: 'AUTH',
      description: 'Account successfully registered and secured.',
    });
    user.activities.push({
      type: 'AUTH',
      description: 'Session login authentication successful.',
    });
    await user.save();
    return user;
  }
};

export const authenticateUser = async (email, password) => {
  const normalizedEmail = email.toLowerCase().trim();

  if (checkMockMode()) {
    const user = mockUsers.get(normalizedEmail);
    if (!user) {
      throw new Error('Invalid email or password');
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new Error('Invalid email or password');
    }
    // Log login activity
    user.activities.push({
      type: 'AUTH',
      description: 'Session login authentication successful.',
      timestamp: new Date(),
    });
    user.updatedAt = new Date();
    mockUsers.set(normalizedEmail, user);
    mockUsersById.set(user._id, user);
    return user;
  } else {
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      throw new Error('Invalid email or password');
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new Error('Invalid email or password');
    }
    // Log login activity
    user.activities.push({
      type: 'AUTH',
      description: 'Session login authentication successful.',
    });
    await user.save();
    return user;
  }
};

export const getUserById = async (id) => {
  if (checkMockMode()) {
    const user = mockUsersById.get(id);
    if (!user) return null;
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } else {
    return await User.findById(id).select('-password');
  }
};

export const updateSubscriptions = async (userId, subscriptions) => {
  const allowed = ['GOOG', 'TSLA', 'AMZN', 'META', 'NVDA'];
  const filtered = subscriptions.map(s => s.toUpperCase()).filter(sym => allowed.includes(sym));

  if (checkMockMode()) {
    const user = mockUsersById.get(userId);
    if (!user) throw new Error('User not found');
    
    const prevSubs = user.subscriptions || [];
    const added = filtered.filter(s => !prevSubs.includes(s));
    const removed = prevSubs.filter(s => !filtered.includes(s));

    user.subscriptions = filtered;
    
    // Add logs
    added.forEach(sym => {
      user.activities.push({
        type: 'SYSTEM',
        description: `Subscribed to ${sym} market ticker feed.`,
        timestamp: new Date()
      });
    });
    removed.forEach(sym => {
      user.activities.push({
        type: 'SYSTEM',
        description: `Unsubscribed from ${sym} market ticker feed.`,
        timestamp: new Date()
      });
    });

    user.updatedAt = new Date();
    mockUsersById.set(userId, user);
    mockUsers.set(user.email, user);
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } else {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    const prevSubs = user.subscriptions || [];
    const added = filtered.filter(s => !prevSubs.includes(s));
    const removed = prevSubs.filter(s => !filtered.includes(s));

    user.subscriptions = filtered;
    added.forEach(sym => {
      user.activities.push({
        type: 'SYSTEM',
        description: `Subscribed to ${sym} market ticker feed.`,
      });
    });
    removed.forEach(sym => {
      user.activities.push({
        type: 'SYSTEM',
        description: `Unsubscribed from ${sym} market ticker feed.`,
      });
    });

    await user.save();
    return await User.findById(userId).select('-password');
  }
};

export const updateHoldings = async (userId, symbol, quantity) => {
  // Legacy manual holdings adjustment route fallback (now simulated via buy/sell mostly)
  const allowed = ['GOOG', 'TSLA', 'AMZN', 'META', 'NVDA'];
  const sym = symbol.toUpperCase();
  if (!allowed.includes(sym)) {
    throw new Error('Unsupported stock symbol');
  }
  
  const qty = Math.max(0, Number(quantity) || 0);

  if (checkMockMode()) {
    const user = mockUsersById.get(userId);
    if (!user) throw new Error('User not found');
    
    if (!user.holdings) user.holdings = {};
    const oldQty = user.holdings[sym] || 0;
    
    if (qty === 0) {
      delete user.holdings[sym];
    } else {
      user.holdings[sym] = qty;
    }

    user.activities.push({
      type: 'SYSTEM',
      description: `Manual position sync: Adjusted ${sym} from ${oldQty} to ${qty} shares.`,
      timestamp: new Date(),
    });
    
    user.updatedAt = new Date();
    mockUsersById.set(userId, user);
    mockUsers.set(user.email, user);
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } else {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');
    
    if (!user.holdings) user.holdings = new Map();
    const oldQty = user.holdings.get(sym) || 0;
    
    if (qty === 0) {
      user.holdings.delete(sym);
    } else {
      user.holdings.set(sym, qty);
    }
    
    user.activities.push({
      type: 'SYSTEM',
      description: `Manual position sync: Adjusted ${sym} from ${oldQty} to ${qty} shares.`,
    });

    await user.save();
    return await User.findById(userId).select('-password');
  }
};

// ----------------------------------------------------
// NEW TRADING SIMULATION FUNCTIONALITY
// ----------------------------------------------------
export const simulateTrade = async (userId, symbol, tradeType, quantity) => {
  const allowed = ['GOOG', 'TSLA', 'AMZN', 'META', 'NVDA'];
  const sym = symbol.toUpperCase();
  if (!allowed.includes(sym)) {
    throw new Error('Unsupported stock symbol');
  }

  const qty = parseInt(quantity, 10);
  if (isNaN(qty) || qty <= 0) {
    throw new Error('Quantity must be a positive integer');
  }

  const type = tradeType.toUpperCase();
  if (type !== 'BUY' && type !== 'SELL') {
    throw new Error('Trade type must be BUY or SELL');
  }

  // Fetch current stock price
  const stocks = await getAllStocks();
  const stock = stocks.find(s => s.symbol === sym);
  if (!stock) {
    throw new Error('Stock price not available');
  }
  
  const price = stock.price;
  const transactionValue = parseFloat((price * qty).toFixed(2));

  if (checkMockMode()) {
    const user = mockUsersById.get(userId);
    if (!user) throw new Error('User not found');

    if (type === 'BUY') {
      if (user.cash < transactionValue) {
        throw new Error(`Insufficient funds. Required: ${formatINR(transactionValue)}, Available: ${formatINR(user.cash)}`);
      }
      user.cash = parseFloat((user.cash - transactionValue).toFixed(2));
      if (!user.holdings) user.holdings = {};
      user.holdings[sym] = (user.holdings[sym] || 0) + qty;
    } else {
      const currentOwned = user.holdings?.[sym] || 0;
      if (currentOwned < qty) {
        throw new Error(`Insufficient shares owned. Required: ${qty}, Owned: ${currentOwned}`);
      }
      user.cash = parseFloat((user.cash + transactionValue).toFixed(2));
      user.holdings[sym] = currentOwned - qty;
      if (user.holdings[sym] === 0) {
        delete user.holdings[sym];
      }
    }

    user.trades.push({
      _id: `mock_t_${Math.random().toString(36).substr(2, 9)}`,
      symbol: sym,
      type,
      quantity: qty,
      price,
      timestamp: new Date()
    });

    user.activities.push({
      _id: `mock_act_${Math.random().toString(36).substr(2, 9)}`,
      type: 'TRADE',
      description: `Executed simulated ${type}: ${qty} shares of ${sym} at ${formatINR(price)} (Value: ${formatINR(transactionValue)})`,
      timestamp: new Date()
    });

    user.updatedAt = new Date();
    mockUsersById.set(userId, user);
    mockUsers.set(user.email, user);
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } else {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    if (type === 'BUY') {
      if (user.cash < transactionValue) {
        throw new Error(`Insufficient funds. Required: ${formatINR(transactionValue)}, Available: ${formatINR(user.cash)}`);
      }
      user.cash = parseFloat((user.cash - transactionValue).toFixed(2));
      if (!user.holdings) user.holdings = new Map();
      const currentHold = user.holdings.get(sym) || 0;
      user.holdings.set(sym, currentHold + qty);
    } else {
      const currentHold = user.holdings ? (user.holdings.get(sym) || 0) : 0;
      if (currentHold < qty) {
        throw new Error(`Insufficient shares owned. Required: ${qty}, Owned: ${currentHold}`);
      }
      user.cash = parseFloat((user.cash + transactionValue).toFixed(2));
      const newQty = currentHold - qty;
      if (newQty === 0) {
        user.holdings.delete(sym);
      } else {
        user.holdings.set(sym, newQty);
      }
    }

    user.trades.push({
      symbol: sym,
      type,
      quantity: qty,
      price,
    });

    user.activities.push({
      type: 'TRADE',
      description: `Executed simulated ${type}: ${qty} shares of ${sym} at ${formatINR(price)} (Value: ${formatINR(transactionValue)})`,
    });

    await user.save();
    return await User.findById(userId).select('-password');
  }
};

// ----------------------------------------------------
// ALERTS CONFIGURATION FUNCTIONALITY
// ----------------------------------------------------
export const addPriceAlert = async (userId, symbol, targetPrice, condition) => {
  const allowed = ['GOOG', 'TSLA', 'AMZN', 'META', 'NVDA'];
  const sym = symbol.toUpperCase();
  if (!allowed.includes(sym)) {
    throw new Error('Unsupported stock symbol');
  }

  const target = parseFloat(targetPrice);
  if (isNaN(target) || target <= 0) {
    throw new Error('Target price must be a positive number');
  }

  const cond = condition === '<=' ? '<=' : '>=';

  if (checkMockMode()) {
    const user = mockUsersById.get(userId);
    if (!user) throw new Error('User not found');

    const alertId = `mock_al_${Math.random().toString(36).substr(2, 9)}`;
    const newAlert = {
      _id: alertId,
      symbol: sym,
      targetPrice: target,
      condition: cond,
      isActive: true,
      isTriggered: false,
      createdAt: new Date()
    };

    user.alerts.push(newAlert);
    user.activities.push({
      _id: `mock_act_${Math.random().toString(36).substr(2, 9)}`,
      type: 'ALERT',
      description: `Created price alert: Notify when ${sym} is ${cond} ${formatINR(target)}`,
      timestamp: new Date()
    });

    user.updatedAt = new Date();
    mockUsersById.set(userId, user);
    mockUsers.set(user.email, user);
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } else {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    user.alerts.push({
      symbol: sym,
      targetPrice: target,
      condition: cond,
    });

    user.activities.push({
      type: 'ALERT',
      description: `Created price alert: Notify when ${sym} is ${cond} ${formatINR(target)}`,
    });

    await user.save();
    return await User.findById(userId).select('-password');
  }
};

export const removePriceAlert = async (userId, alertId) => {
  if (checkMockMode()) {
    const user = mockUsersById.get(userId);
    if (!user) throw new Error('User not found');

    const alertIdx = user.alerts.findIndex(al => al._id.toString() === alertId.toString());
    if (alertIdx === -1) throw new Error('Alert not found');

    const deleted = user.alerts[alertIdx];
    user.alerts.splice(alertIdx, 1);

    user.activities.push({
      _id: `mock_act_${Math.random().toString(36).substr(2, 9)}`,
      type: 'ALERT',
      description: `Cancelled price alert: target ${formatINR(deleted.targetPrice)} for ${deleted.symbol}`,
      timestamp: new Date()
    });

    user.updatedAt = new Date();
    mockUsersById.set(userId, user);
    mockUsers.set(user.email, user);
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } else {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    const alert = user.alerts.id(alertId);
    if (!alert) throw new Error('Alert not found');

    user.activities.push({
      type: 'ALERT',
      description: `Cancelled price alert: target ${formatINR(alert.targetPrice)} for ${alert.symbol}`,
    });

    alert.deleteOne();
    await user.save();
    return await User.findById(userId).select('-password');
  }
};

// Reset account virtual funds
export const resetUserAccount = async (userId) => {
  if (checkMockMode()) {
    const user = mockUsersById.get(userId);
    if (!user) throw new Error('User not found');

    user.cash = INITIAL_VIRTUAL_CASH;
    user.holdings = {};
    user.alerts = [];
    user.trades = [];
    
    user.activities.push({
      _id: `mock_act_${Math.random().toString(36).substr(2, 9)}`,
      type: 'SYSTEM',
      description: `Account trading statistics reset to initial values (${formatINR(INITIAL_VIRTUAL_CASH)} virtual cash).`,
      timestamp: new Date()
    });

    user.updatedAt = new Date();
    mockUsersById.set(userId, user);
    mockUsers.set(user.email, user);
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } else {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    user.cash = INITIAL_VIRTUAL_CASH;
    user.holdings = new Map();
    user.alerts = [];
    user.trades = [];

    user.activities.push({
      type: 'SYSTEM',
      description: `Account trading statistics reset to initial values (${formatINR(INITIAL_VIRTUAL_CASH)} virtual cash).`,
    });

    await user.save();
    return await User.findById(userId).select('-password');
  }
};

// Retrieve all connected users for Admin monitoring panel
export const getActiveUserStats = async () => {
  if (checkMockMode()) {
    const users = Array.from(mockUsersById.values()).map(u => ({
      email: u.email,
      subscriptions: u.subscriptions.length,
      alerts: u.alerts.length,
      cash: u.cash,
    }));
    return users;
  } else {
    const users = await User.find({}, 'email subscriptions alerts cash');
    return users.map(u => ({
      email: u.email,
      subscriptions: u.subscriptions.length,
      alerts: u.alerts.length,
      cash: u.cash,
    }));
  }
};

// ----------------------------------------------------
// ALERTS ENGINE - EVALUATION INTERVAL HANDLER
// ----------------------------------------------------
export const checkAndTriggerAlerts = async (symbol, currentPrice, io) => {
  const sym = symbol.toUpperCase();

  if (checkMockMode()) {
    // Process mock cache
    for (const user of mockUsersById.values()) {
      let changed = false;
      
      for (const alert of user.alerts) {
        if (alert.isActive && alert.symbol === sym) {
          const crossUp = alert.condition === '>=' && currentPrice >= alert.targetPrice;
          const crossDown = alert.condition === '<=' && currentPrice <= alert.targetPrice;
          
          if (crossUp || crossDown) {
            alert.isActive = false;
            alert.isTriggered = true;
            changed = true;
            
            // Log trigger
            user.activities.push({
              _id: `mock_act_${Math.random().toString(36).substr(2, 9)}`,
              type: 'ALERT',
              description: `🚨 Alert Triggered: ${sym} reached ${formatINR(currentPrice)} (Target: ${alert.condition} ${formatINR(alert.targetPrice)})`,
              timestamp: new Date()
            });

            // Emit via WebSocket to matched sockets
            for (const socket of io.sockets.sockets.values()) {
              if (socket.userId === user._id) {
                socket.emit('alertTriggered', { alert, currentPrice });
              }
            }
          }
        }
      }
      
      if (changed) {
        user.updatedAt = new Date();
        mockUsersById.set(user._id, user);
        mockUsers.set(user.email, user);
      }
    }
  } else {
    try {
      // Find all users who have an active alert matching the criteria
      // To perform this easily in MongoDB, we fetch users with active alerts for the symbol
      const query = {
        "alerts": {
          $elemMatch: {
            symbol: sym,
            isActive: true,
            $or: [
              { condition: '>=', targetPrice: { $lte: currentPrice } },
              { condition: '<=', targetPrice: { $gte: currentPrice } }
            ]
          }
        }
      };

      const users = await User.find(query);

      for (const user of users) {
        let changed = false;
        
        for (const alert of user.alerts) {
          if (alert.isActive && alert.symbol === sym) {
            const crossUp = alert.condition === '>=' && currentPrice >= alert.targetPrice;
            const crossDown = alert.condition === '<=' && currentPrice <= alert.targetPrice;
            
            if (crossUp || crossDown) {
              alert.isActive = false;
              alert.isTriggered = true;
              changed = true;
              
              user.activities.push({
                type: 'ALERT',
                description: `🚨 Alert Triggered: ${sym} reached ${formatINR(currentPrice)} (Target: ${alert.condition} ${formatINR(alert.targetPrice)})`,
              });

              // Find user's active sockets and push notifications
              for (const socket of io.sockets.sockets.values()) {
                if (socket.userId && socket.userId.toString() === user._id.toString()) {
                  socket.emit('alertTriggered', { alert, currentPrice });
                }
              }
            }
          }
        }
        
        if (changed) {
          await user.save();
        }
      }
    } catch (err) {
      console.error('[Alerts Scanner Error]', err.message);
    }
  }
};
