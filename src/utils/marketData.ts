/**
 * Centralized Market Data Utility
 * Handles real-time stock price fetching from Finnhub API
 */

/**
 * Normalize stock symbol for Finnhub API
 * @param symbol - Original stock symbol
 * @returns Normalized symbol for Finnhub API
 */
export function normalizeSymbol(symbol: string): string {
  // If symbol already has a suffix, return as-is
  if (symbol.includes('.')) {
    return symbol;
  }
  
  // For Thai stocks, add .BK suffix if it doesn't exist
  // Common Thai stock symbols that might need normalization
  const thaiStocks = ['PTT', 'AOT', 'SCB', 'KBANK', 'BBL', 'BAY', 'KTB', 'TMB', 'TISCO', 'SCCC', 'CPN', 'CPALL', 'HMPRO', 'BDMS', 'BH', 'ADVANC', 'INTUCH', 'TRUE', 'DTAC', 'AIS'];
  
  if (thaiStocks.includes(symbol.toUpperCase())) {
    console.warn(`Thai stock symbol "${symbol}" detected. Consider using "${symbol}.BK" for better accuracy with Finnhub API.`);
    return `${symbol}.BK`;
  }
  
  return symbol;
}

export interface StockQuote {
  c: number;           // Current price
  d: number;           // Change
  dp: number;          // Percent change
  h: number;           // High price of the day
  l: number;           // Low price of the day
  o: number;           // Open price of the day
  pc: number;          // Previous close price
}

export interface MarketDataResponse {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  timestamp: Date;
}

/**
 * Fetch live stock prices from Finnhub API
 * @param symbols - Array of stock symbols to fetch prices for
 * @returns Map<string, number> - Symbol to current price mapping
 */
export async function fetchLivePrices(symbols: string[]): Promise<Map<string, number>> {
  const apiKey = import.meta.env.VITE_FINNHUB_API_KEY;
  
  if (!apiKey) {
    console.warn('Finnhub API key not configured - returning empty prices');
    return new Map();
  }

  if (symbols.length === 0) {
    return new Map();
  }

  const priceMap = new Map<string, number>();
  
  try {
    // Fetch prices in parallel for better performance
    const promises = symbols.map(async (symbol) => {
      try {
        // Normalize symbol for Finnhub API
        const normalizedSymbol = normalizeSymbol(symbol);
        
        const response = await fetch(
          `https://finnhub.io/api/v1/quote?symbol=${normalizedSymbol}&token=${apiKey}`
        );
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data: StockQuote = await response.json();
        
        // Finnhub API returns current price in 'c' property, not 'current'
        const currentPrice = data.c;
        
        // Validate response data - more robust validation
        if (currentPrice === undefined || currentPrice === null) {
          throw new Error(`Missing current price for ${symbol}`);
        }
        
        // Accept zero prices (some stocks might be at $0) but validate it's a number
        if (typeof currentPrice !== 'number' || isNaN(currentPrice)) {
          throw new Error(`Invalid price data for ${symbol}: ${currentPrice}`);
        }
        
        // Additional validation: ensure price is reasonable (not negative, not extremely small/large)
        if (currentPrice < 0) {
          throw new Error(`Negative price detected for ${symbol}: ${currentPrice}`);
        }
        
        // Warn about zero prices but still accept them (could be valid for some stocks)
        if (currentPrice === 0) {
          console.warn(`Zero price detected for ${symbol}. This might indicate delisted or invalid stock.`);
        }
        
        // Store with original symbol key, not normalized symbol
        priceMap.set(symbol, currentPrice);
      } catch (error) {
        console.error(`Failed to fetch price for ${symbol}:`, error);
        // Continue with other symbols even if one fails
      }
    });
    
    await Promise.all(promises);
    
    return priceMap;
  } catch (error) {
    console.error('Error fetching live prices:', error);
    return new Map();
  }
}

/**
 * Fetch detailed market data with change information
 * @param symbols - Array of stock symbols to fetch data for
 * @returns Map<string, MarketDataResponse> - Symbol to detailed market data mapping
 */
export async function fetchMarketData(symbols: string[]): Promise<Map<string, MarketDataResponse>> {
  const apiKey = import.meta.env.VITE_FINNHUB_API_KEY;
  
  if (!apiKey) {
    console.warn('Finnhub API key not configured - returning empty market data');
    return new Map();
  }

  if (symbols.length === 0) {
    return new Map();
  }

  const marketDataMap = new Map<string, MarketDataResponse>();
  
  try {
    const promises = symbols.map(async (symbol) => {
      try {
        // Normalize symbol for Finnhub API
        const normalizedSymbol = normalizeSymbol(symbol);
        
        const response = await fetch(
          `https://finnhub.io/api/v1/quote?symbol=${normalizedSymbol}&token=${apiKey}`
        );
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data: StockQuote = await response.json();
        
        // Finnhub API returns current price in 'c' property, not 'current'
        const currentPrice = data.c;
        
        // Validate response data - more robust validation
        if (currentPrice === undefined || currentPrice === null) {
          throw new Error(`Missing current price for ${symbol}`);
        }
        
        // Accept zero prices (some stocks might be at $0) but validate it's a number
        if (typeof currentPrice !== 'number' || isNaN(currentPrice)) {
          throw new Error(`Invalid price data for ${symbol}: ${currentPrice}`);
        }
        
        // Additional validation: ensure price is reasonable (not negative, not extremely small/large)
        if (currentPrice < 0) {
          throw new Error(`Negative price detected for ${symbol}: ${currentPrice}`);
        }
        
        // Warn about zero prices but still accept them (could be valid for some stocks)
        if (currentPrice === 0) {
          console.warn(`Zero price detected for ${symbol}. This might indicate delisted or invalid stock.`);
        }
        
        const marketData: MarketDataResponse = {
          symbol,
          price: currentPrice,
          change: data.d || 0,
          changePercent: data.dp || 0,
          timestamp: new Date()
        };
        
        marketDataMap.set(symbol, marketData);
      } catch (error) {
        console.error(`Failed to fetch market data for ${symbol}:`, error);
      }
    });
    
    await Promise.all(promises);
    
    return marketDataMap;
  } catch (error) {
    console.error('Error fetching market data:', error);
    return new Map();
  }
}

/**
 * Utility function to calculate profit/loss metrics
 * @param shares - Number of shares owned
 * @param avgCost - Average cost per share
 * @param currentPrice - Current market price
 * @returns Object with calculated metrics
 */
export function calculateProfitLoss(shares: number, avgCost: number, currentPrice: number) {
  const value = shares * currentPrice;
  const cost = shares * avgCost;
  const pl = currentPrice - avgCost;
  const totalPL = pl * shares;
  const plPercent = avgCost > 0 ? (pl / avgCost) * 100 : 0;
  
  return {
    value,
    cost,
    pl,
    totalPL,
    plPercent,
    isProfit: pl > 0
  };
}

/**
 * Utility function to format currency values
 * @param amount - Amount to format
 * @param currency - Currency code (default: USD)
 * @returns Formatted currency string
 */
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

/**
 * Utility function to format percentage values
 * @param percent - Percentage value
 * @returns Formatted percentage string
 */
export function formatPercentage(percent: number): string {
  const sign = percent >= 0 ? '+' : '';
  return `${sign}${percent.toFixed(2)}%`;
}

/**
 * Utility function to get appropriate CSS class for price change
 * @param change - Price change value
 * @returns CSS class name
 */
export function getPriceChangeClass(change: number): string {
  if (change > 0) return 'text-positive';
  if (change < 0) return 'text-negative';
  return 'text-muted';
}

/**
 * Cache mechanism to reduce API calls
 */
class PriceCache {
  private cache = new Map<string, { price: number; timestamp: number }>();
  private readonly CACHE_DURATION = 8000; // 8 seconds for more real-time accuracy

  get(symbol: string): number | null {
    const cached = this.cache.get(symbol);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.price;
    }
    return null;
  }

  set(symbol: string, price: number): void {
    this.cache.set(symbol, {
      price,
      timestamp: Date.now()
    });
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }
}

// Export singleton instance
export const priceCache = new PriceCache();

/**
 * Fetch live prices with caching
 * @param symbols - Array of stock symbols to fetch prices for
 * @returns Map<string, number> - Symbol to current price mapping
 */
export async function fetchLivePricesWithCache(symbols: string[]): Promise<Map<string, number>> {
  const uncachedSymbols: string[] = [];
  const priceMap = new Map<string, number>();

  // Check cache first
  symbols.forEach(symbol => {
    const cachedPrice = priceCache.get(symbol);
    if (cachedPrice !== null) {
      priceMap.set(symbol, cachedPrice);
    } else {
      uncachedSymbols.push(symbol);
    }
  });

  // Fetch uncached symbols
  if (uncachedSymbols.length > 0) {
    const freshPrices = await fetchLivePrices(uncachedSymbols);
    
    // Update cache and results
    freshPrices.forEach((price, symbol) => {
      priceCache.set(symbol, price);
      priceMap.set(symbol, price);
    });
  }

  return priceMap;
}
