import Stock from '../models/Stock.js';
import { checkMockMode } from '../config/db.js';
import { mockStocks, INITIAL_STOCKS } from './mockDbStore.js';

export const seedStocks = async () => {
  if (checkMockMode()) {
    console.log('[Stock Service] Mock stocks loaded from memory.');
    return Array.from(mockStocks.values());
  } else {
    try {
      const count = await Stock.countDocuments();
      if (count === 0) {
        console.log('[Stock Service] Seeding initial stocks into MongoDB...');
        await Stock.insertMany(INITIAL_STOCKS);
        console.log('[Stock Service] Seeding complete.');
      } else {
        // Keep stock prices aligned with INR seed values
        for (const seed of INITIAL_STOCKS) {
          await Stock.findOneAndUpdate(
            { symbol: seed.symbol },
            {
              $set: {
                name: seed.name,
                price: seed.price,
                open: seed.open,
                high: seed.high,
                low: seed.low,
                change: seed.change,
                changePercent: seed.changePercent,
              },
            }
          );
        }
      }
      return await Stock.find();
    } catch (error) {
      console.error('[Stock Service] Error seeding stocks:', error.message);
      return INITIAL_STOCKS;
    }
  }
};

export const getAllStocks = async () => {
  if (checkMockMode()) {
    return Array.from(mockStocks.values());
  } else {
    return await Stock.find();
  }
};

export const updateStockPriceInDB = async (symbol, updates) => {
  const sym = symbol.toUpperCase();
  if (checkMockMode()) {
    const stock = mockStocks.get(sym);
    if (!stock) return null;
    const updatedStock = { ...stock, ...updates, updatedAt: new Date() };
    mockStocks.set(sym, updatedStock);
    return updatedStock;
  } else {
    return await Stock.findOneAndUpdate(
      { symbol: sym },
      { $set: updates },
      { new: true }
    );
  }
};
