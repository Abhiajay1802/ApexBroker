import { getAllStocks, updateStockPriceInDB } from './stockService.js';
import { checkAndTriggerAlerts } from './userService.js';

const STOCK_SIM_CONFIG = {
  GOOG: { min: 8300.0, max: 20750.0, volatility: 0.0015, drift: 0.0001 },
  TSLA: { min: 6640.0, max: 29050.0, volatility: 0.0035, drift: 0.0002 },
  AMZN: { min: 8300.0, max: 24900.0, volatility: 0.0018, drift: 0.00015 },
  META: { min: 24900.0, max: 53950.0, volatility: 0.0022, drift: 0.0001 },
  NVDA: { min: 41500.0, max: 124500.0, volatility: 0.0045, drift: 0.0003 },
};

let simulationInterval = null;

export const startStockSimulation = async (io) => {
  if (simulationInterval) {
    clearInterval(simulationInterval);
  }

  // Get initial stock prices from DB/mock
  let stocks = await getAllStocks();

  console.log('[Simulation Service] Starting simulation ticker (1s intervals)...');

  simulationInterval = setInterval(async () => {
    try {
      // Re-fetch all current prices
      stocks = await getAllStocks();

      for (const stock of stocks) {
        const config = STOCK_SIM_CONFIG[stock.symbol];
        if (!config) continue;

        const currentPrice = stock.price;
        
        // Bounded Random Walk Algorithm:
        // change = price * volatility * (random - 0.5 + drift)
        // Ensure random walk is bounded and tends to drift upwards realistically
        const randomFactor = Math.random() - 0.49; // Slightly positive skew (0.01)
        const priceStep = currentPrice * config.volatility * (randomFactor + config.drift);
        
        let newPrice = parseFloat((currentPrice + priceStep).toFixed(2));

        // Bounce back if price breaches the boundaries
        if (newPrice >= config.max) {
          newPrice = config.max - Math.abs(priceStep) * 2;
        } else if (newPrice <= config.min) {
          newPrice = config.min + Math.abs(priceStep) * 2;
        }
        
        newPrice = parseFloat(newPrice.toFixed(2));

        // Update high & low for the day
        const open = stock.open || currentPrice;
        const high = parseFloat(Math.max(stock.high || newPrice, newPrice).toFixed(2));
        const low = parseFloat(Math.min(stock.low || newPrice, newPrice).toFixed(2));
        
        // Calculate daily changes
        const change = parseFloat((newPrice - open).toFixed(2));
        const changePercent = parseFloat(((change / open) * 100).toFixed(2));

        const updates = {
          price: newPrice,
          change,
          changePercent,
          high,
          low,
        };

        // Save to DB or in-memory
        const updatedStock = await updateStockPriceInDB(stock.symbol, updates);

        if (updatedStock) {
          // Broadcast price update only to the specific stock's room
          io.to(`stock:${stock.symbol}`).emit('stockUpdate', {
            symbol: updatedStock.symbol,
            price: updatedStock.price,
            change: updatedStock.change,
            changePercent: updatedStock.changePercent,
            high: updatedStock.high,
            low: updatedStock.low,
            updatedAt: updatedStock.updatedAt || new Date(),
          });

          // Check and trigger users alerts based on the new price
          await checkAndTriggerAlerts(updatedStock.symbol, updatedStock.price, io);
        }
      }
    } catch (error) {
      console.error('[Simulation Service] Error in simulation cycle:', error.message);
    }
  }, 1000);
};

export const stopStockSimulation = () => {
  if (simulationInterval) {
    clearInterval(simulationInterval);
    simulationInterval = null;
    console.log('[Simulation Service] Simulation ticker stopped.');
  }
};
