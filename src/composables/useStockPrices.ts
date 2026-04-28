import { ref, computed } from 'vue';
import { useQuasar } from 'quasar';

export interface StockPrice {
  symbol: string;
  current: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  lastUpdated: Date;
}

export interface StockQuoteResponse {
  current: number;
  change: number;
  percent_change: number;
  high: number;
  low: number;
  open: number;
  previous_close: number;
}

const stockPrices = ref<Map<string, StockPrice>>(new Map());
const loading = ref<Set<string>>(new Set());
const error = ref<string | null>(null);
const refreshInterval = ref<NodeJS.Timeout | null>(null);

// Cache for API responses to reduce calls
const priceCache = ref<Map<string, { data: StockPrice; timestamp: number }>>(new Map());
const CACHE_DURATION = 30000; // 30 seconds cache

/**
 * Centralized composable for managing real-time stock prices
 * Provides caching, automatic refresh, and error handling
 */
export function useStockPrices() {
  const $q = useQuasar();

  /**
   * Fetch real-time stock price from Finnhub API
   */
  const fetchStockPrice = async (symbol: string): Promise<StockPrice | null> => {
    const apiKey = import.meta.env.VITE_FINNHUB_API_KEY;
    
    if (!apiKey) {
      console.warn('Finnhub API key not configured');
      return null;
    }

    // Check cache first
    const cached = priceCache.value.get(symbol);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    loading.value.add(symbol);
    
    try {
      const response = await fetch(
        `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data: StockQuoteResponse = await response.json();
      
      // Validate response data
      if (data.current === 0 || !data.current) {
        throw new Error(`Invalid price data for ${symbol}`);
      }
      
      const stockPrice: StockPrice = {
        symbol,
        current: data.current,
        change: data.change || 0,
        changePercent: data.percent_change || 0,
        high: data.high || data.current,
        low: data.low || data.current,
        open: data.open || data.current,
        previousClose: data.previous_close || data.current,
        lastUpdated: new Date()
      };
      
      // Update cache and main storage
      priceCache.value.set(symbol, { data: stockPrice, timestamp: Date.now() });
      stockPrices.value.set(symbol, stockPrice);
      
      return stockPrice;
    } catch (err) {
      console.error(`Failed to fetch price for ${symbol}:`, err);
      error.value = err instanceof Error ? err.message : 'Unknown error';
      
      // Show user-friendly error notification
      $q.notify({
        type: 'negative',
        message: `Failed to fetch price for ${symbol}`,
        position: 'top',
        timeout: 3000
      });
      
      return null;
    } finally {
      loading.value.delete(symbol);
    }
  };

  /**
   * Fetch multiple stock prices in parallel
   */
  const fetchMultiplePrices = async (symbols: string[]): Promise<Map<string, StockPrice>> => {
    const results = new Map<string, StockPrice>();
    
    // Filter out symbols that are already cached
    const symbolsToFetch = symbols.filter(symbol => {
      const cached = priceCache.value.get(symbol);
      return !cached || Date.now() - cached.timestamp >= CACHE_DURATION;
    });
    
    // Fetch in parallel for better performance
    const promises = symbolsToFetch.map(async (symbol) => {
      const price = await fetchStockPrice(symbol);
      if (price) {
        results.set(symbol, price);
      }
    });
    
    await Promise.all(promises);
    
    // Combine cached and fresh data
    symbols.forEach(symbol => {
      const cached = priceCache.value.get(symbol);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        results.set(symbol, cached.data);
      }
    });
    
    return results;
  };

  /**
   * Get stock price for a specific symbol
   */
  const getStockPrice = (symbol: string): StockPrice | undefined => {
    return stockPrices.value.get(symbol);
  };

  /**
   * Check if a symbol is currently loading
   */
  const isLoading = (symbol: string): boolean => {
    return loading.value.has(symbol);
  };

  /**
   * Get all current stock prices
   */
  const getAllPrices = (): Map<string, StockPrice> => {
    return new Map(stockPrices.value);
  };

  /**
   * Start automatic refresh for specific symbols
   */
  const startAutoRefresh = (symbols: string[], intervalMs: number = 60000) => {
    stopAutoRefresh(); // Clear any existing interval
    
    refreshInterval.value = setInterval(() => {
      void fetchMultiplePrices(symbols);
    }, intervalMs);
    
    // Initial fetch
    void fetchMultiplePrices(symbols);
  };

  /**
   * Stop automatic refresh
   */
  const stopAutoRefresh = () => {
    if (refreshInterval.value) {
      clearInterval(refreshInterval.value);
      refreshInterval.value = null;
    }
  };

  /**
   * Clear cache and reset state
   */
  const clearCache = () => {
    stockPrices.value.clear();
    priceCache.value.clear();
    loading.value.clear();
    error.value = null;
  };

  /**
   * Computed properties for reactive access
   */
  const prices = computed(() => stockPrices.value);
  const isLoadingAny = computed(() => loading.value.size > 0);
  const hasError = computed(() => !!error.value);
  const errorMessage = computed(() => error.value);

  return {
    // State
    prices,
    isLoadingAny,
    hasError,
    errorMessage,
    
    // Methods
    fetchStockPrice,
    fetchMultiplePrices,
    getStockPrice,
    isLoading,
    getAllPrices,
    startAutoRefresh,
    stopAutoRefresh,
    clearCache
  };
}

/**
 * Utility function to format currency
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
 * Utility function to format percentage
 */
export function formatPercentage(percent: number): string {
  const sign = percent >= 0 ? '+' : '';
  return `${sign}${percent.toFixed(2)}%`;
}

/**
 * Utility function to determine if price change is positive
 */
export function isPositiveChange(change: number): boolean {
  return change > 0;
}

/**
 * Utility function to get appropriate color class for price change
 */
export function getPriceChangeClass(change: number): string {
  if (change > 0) return 'text-positive';
  if (change < 0) return 'text-negative';
  return 'text-muted';
}
