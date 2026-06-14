import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import stockRoutes from './routes/stockRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Middlewares
app.use(cors({
  origin: '*', // Allow all origins for dev/eval ease
  credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/stocks', stockRoutes);
app.use('/api/admin', adminRoutes);

// Base route for sanity check
app.get('/', (req, res) => {
  res.json({ message: 'Stock Broker API is running.' });
});

// Fallback middlewares
app.use(notFound);
app.use(errorHandler);

export default app;
