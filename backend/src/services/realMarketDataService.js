import { updateStockPriceInDB, getAllStocks } from './stockService.js';
import { checkAndTriggerAlerts } from './userService.js';

const SUPPORTED_SYMBOLS = ['GOOG', 'TSLA', 'AMZN', 'META', 'NVDA'];
const DEFAULT_USD_TO_INR = 83;

let realMarketInterval = null;

const isEnabled = () => String(process.env.USE_REAL_MARKET_DATA || 'false').toLowerCase() === 'true';
const provider = () => String(process.env.MARKET_DATA_PROVIDER || 'alphavantage').toLowerCase();
const pollInterval = () => Math.max(Number(process.env.REAL_MARKET_POLL_INTERVAL_MS) || 60000, 15000);
const usdToInr = () => Number(process.env.USD_TO_INR_RATE) || DEFAULT_USD_TO_INR;

const getApiKey = () => (
  process.env.MARKET_DATA_API_KEY ||
  process.env.ALPHA_VANTAGE_API_KEY ||
  process.env.FINNHUB_API_KEY ||
  process.env.TWELVE_DATA_API_KEY ||
  process.env.POLYGON_API_KEY ||
  ''
);

const toNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const requestJson = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
};

const buildQuoteUrl = (symbol) => {
  const key = getApiKey();
  const encodedSymbol = encodeURIComponent(symbol);

  switch (provider()) {
    case 'finnhub':
      return `https://finnhub.io/api/v1/quote?symbol=${encodedSymbol}&token=${encodeURIComponent(key)}`;
    case 'twelvedata':
    case 'twelve_data':
      return `https://api.twelvedata.com/quote?symbol=${encodedSymbol}&apikey=${encodeURIComponent(key)}`;
    case 'polygon':
      return `https://api.polygon.io/v2/aggs/ticker/${encodedSymbol}/prev?adjusted=true&apiKey=${encodeURIComponent(key)}`;
    case 'alphavantage':
    default:
      return `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodedSymbol}&apikey=${encodeURIComponent(key)}`;
  }
};

const normalizeQuote = (symbol, payload) => {
  switch (provider()) {
    case 'finnhub': {
      const price = toNumber(payload.c);
      const prevClose = toNumber(payload.pc);
      const open = toNumber(payload.o) || prevClose || price;
      const high = toNumber(payload.h) || price;
      const low = toNumber(payload.l) || price;
      if (!price || !open) return null;
      const change = price - open;
      return { symbol, price, open, high, low, change, changePercent: (change / open) * 100 };
    }
    case 'twelvedata':
    case 'twelve_data': {
      if (payload.status === 'error') return null;
      const price = toNumber(payload.close) || toNumber(payload.price);
      const open = toNumber(payload.open) || price;
      const high = toNumber(payload.high) || price;
      const low = toNumber(payload.low) || price;
      const change = toNumber(payload.change) ?? (price - open);
      const changePercent = toNumber(payload.percent_change) ?? ((change / open) * 100);
      if (!price || !open) return null;
      return { symbol, price, open, high, low, change, changePercent };
    }
    case 'polygon': {
      const bar = payload.results?.[0];
      if (!bar) return null;
      const price = toNumber(bar.c);
      const open = toNumber(bar.o) || price;
      const high = toNumber(bar.h) || price;
      const low = toNumber(bar.l) || price;
      if (!price || !open) return null;
      const change = price - open;
      return { symbol, price, open, high, low, change, changePercent: (change / open) * 100 };
    }
    case 'alphavantage':
    default: {
      const quote = payload['Global Quote'];
      if (!quote) return null;
      const price = toNumber(quote['05. price']);
      const open = toNumber(quote['02. open']) || price;
      const high = toNumber(quote['03. high']) || price;
      const low = toNumber(quote['04. low']) || price;
      const change = toNumber(quote['09. change']) ?? (price - open);
      const rawPercent = quote['10. change percent'];
      const changePercent = toNumber(String(rawPercent || '').replace('%', '')) ?? ((change / open) * 100);
      if (!price || !open) return null;
      return { symbol, price, open, high, low, change, changePercent };
    }
  }
};

const convertQuoteToAppCurrency = (quote) => {
  const rate = usdToInr();
  return {
    price: Number((quote.price * rate).toFixed(2)),
    open: Number((quote.open * rate).toFixed(2)),
    high: Number((quote.high * rate).toFixed(2)),
    low: Number((quote.low * rate).toFixed(2)),
    change: Number((quote.change * rate).toFixed(2)),
    changePercent: Number(quote.changePercent.toFixed(2)),
    source: provider(),
    sourceCurrency: 'USD',
  };
};

const fetchQuote = async (symbol) => {
  const payload = await requestJson(buildQuoteUrl(symbol));
  return normalizeQuote(symbol, payload);
};

export const getRealMarketDataConfig = () => ({
  enabled: isEnabled(),
  provider: provider(),
  supportedSymbols: SUPPORTED_SYMBOLS,
  pollIntervalMs: pollInterval(),
});

export const startRealMarketData = async (io) => {
  if (!isEnabled()) {
    console.log('[Real Market Data] Disabled. Simulation remains the active price engine.');
    return false;
  }

  if (!getApiKey()) {
    console.warn('[Real Market Data] USE_REAL_MARKET_DATA=true but no API key was provided. Keeping simulation only.');
    return false;
  }

  if (realMarketInterval) {
    clearInterval(realMarketInterval);
  }

  const tick = async () => {
    const existingStocks = await getAllStocks();
    const existingBySymbol = new Map(existingStocks.map((stock) => [stock.symbol, stock]));

    for (const symbol of SUPPORTED_SYMBOLS) {
      try {
        const quote = await fetchQuote(symbol);
        if (!quote) continue;

        const converted = convertQuoteToAppCurrency(quote);
        const previous = existingBySymbol.get(symbol);
        const updatedStock = await updateStockPriceInDB(symbol, converted);
        if (!updatedStock) continue;

        const payload = {
          symbol: updatedStock.symbol,
          price: updatedStock.price,
          change: updatedStock.change,
          changePercent: updatedStock.changePercent,
          high: updatedStock.high,
          low: updatedStock.low,
          open: updatedStock.open,
          source: converted.source,
          previousPrice: previous?.price,
          updatedAt: updatedStock.updatedAt || new Date(),
        };

        io.to(`stock:${symbol}`).emit('stockUpdate', payload);
        io.emit('liveMarketUpdate', payload);
        await checkAndTriggerAlerts(symbol, updatedStock.price, io);
      } catch (error) {
        console.warn(`[Real Market Data] ${symbol} fetch skipped: ${error.message}`);
      }
    }
  };

  console.log(`[Real Market Data] Starting ${provider()} quote polling (${pollInterval()}ms).`);
  await tick();
  realMarketInterval = setInterval(tick, pollInterval());
  return true;
};

export const stopRealMarketData = () => {
  if (realMarketInterval) {
    clearInterval(realMarketInterval);
    realMarketInterval = null;
    console.log('[Real Market Data] Polling stopped.');
  }
};
