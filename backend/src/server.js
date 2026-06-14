import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';
import { seedStocks } from './services/stockService.js';
import { startStockSimulation } from './services/stockSimulationService.js';
import { startRealMarketData } from './services/realMarketDataService.js';
import { getUserById } from './services/userService.js';
import { socketTracker } from './config/socketTracker.js';

// Load env variables
dotenv.config();

const PORT = process.env.PORT || 5000;

// Setup server
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // Allow all client connections
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Socket.IO Middleware for JWT Authentication
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token || socket.handshake.headers?.auth;
  
  if (!token) {
    console.warn('[Socket.IO] Connection attempt rejected: No token.');
    return next(new Error('Authentication error: Token required'));
  }

  try {
    const decoded = jwt.verify(
      token, 
      process.env.JWT_SECRET || 'super_secret_jwt_token_key_for_stock_broker_123!'
    );
    
    // Validate that the user exists in database/mock
    const user = await getUserById(decoded.id);
    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    socket.userId = decoded.id;
    socket.userEmail = user.email;
    next();
  } catch (error) {
    console.warn('[Socket.IO] Connection attempt rejected: Invalid token.', error.message);
    return next(new Error('Authentication error: Invalid token'));
  }
});

// Socket.IO Connection Handler
io.on('connection', async (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.userEmail} (ID: ${socket.userId}, Socket: ${socket.id})`);

  // Track socket connection
  socketTracker.activeSockets.add(socket.id);
  socketTracker.activeUsers.set(socket.id, { email: socket.userEmail, userId: socket.userId });

  try {
    // 1. Fetch user's current subscriptions and automatically join rooms
    const user = await getUserById(socket.userId);
    if (user && Array.isArray(user.subscriptions)) {
      user.subscriptions.forEach((symbol) => {
        const roomName = `stock:${symbol.toUpperCase()}`;
        socket.join(roomName);
        console.log(`[Socket.IO] Socket ${socket.id} joined room ${roomName}`);
      });
    }

    // 2. Handle dynamic room synchronization when subscriptions change
    socket.on('syncSubscriptions', (symbols) => {
      if (!Array.isArray(symbols)) return;
      
      console.log(`[Socket.IO] Syncing subscriptions for ${socket.userEmail}. New list:`, symbols);
      
      // First, leave all current stock rooms
      const currentRooms = Array.from(socket.rooms);
      currentRooms.forEach((room) => {
        if (room.startsWith('stock:')) {
          socket.leave(room);
        }
      });

      // Join the new stock rooms
      symbols.forEach((symbol) => {
        const roomName = `stock:${symbol.toUpperCase()}`;
        socket.join(roomName);
      });
      
      socket.emit('syncSuccess', { message: 'Subscriptions synced successfully' });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.userEmail} (Socket: ${socket.id})`);
      // Untrack socket connection
      socketTracker.activeSockets.delete(socket.id);
      socketTracker.activeUsers.delete(socket.id);
    });
  } catch (error) {
    console.error('[Socket.IO] Error handling connection:', error.message);
  }
});

// Boot Server and database
const startServer = async () => {
  await connectDB();
  await seedStocks();
  
  // Start simulation ticker. The real-market layer is additive and can override prices when enabled.
  startStockSimulation(io);
  await startRealMarketData(io);
  
  server.listen(PORT, () => {
    console.log(`[Server] running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error('[Server] Fatal boot error:', error.message);
  process.exit(1);
});


