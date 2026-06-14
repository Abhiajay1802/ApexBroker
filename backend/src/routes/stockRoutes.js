import express from 'express';
import { 
  getStocks, 
  updateUserSubscriptionsRoute, 
  updateUserHoldingsRoute,
  executeTradeRoute,
  createAlertRoute,
  deleteAlertRoute,
  resetAccountRoute
} from '../controllers/stockController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // All stock routes require auth

router.get('/', getStocks);
router.put('/subscriptions', updateUserSubscriptionsRoute);
router.put('/holdings', updateUserHoldingsRoute);
router.post('/trade', executeTradeRoute);
router.post('/alerts', createAlertRoute);
router.delete('/alerts/:id', deleteAlertRoute);
router.post('/reset', resetAccountRoute);

export default router;
