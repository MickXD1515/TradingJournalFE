<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useQuasar } from 'quasar';
import { usePortfolioStore } from 'stores/PortfolioStore';
import { useLanguageStore } from 'stores/LanguageStore';
import { fetchLivePricesWithCache, calculateProfitLoss } from 'src/utils/marketData';
import { generateAIInsights, type AIInsights } from 'src/services/aiAdvisor';
import { api } from 'boot/axios';
import VueApexCharts from 'vue3-apexcharts';

// TypeScript interfaces
interface StockHolding {
  symbol: string;
  name: string;
  quantity: number;
  value: number;
  profit: number;
  currentPrice?: number;
}

interface ExtendedPortfolio {
  id: number;
  name: string;
  current_balance?: number | string;
  created_at?: string | Date;
  stockHoldings: StockHolding[];
  totalValue: number;
  totalProfit: number;
  topStocks: StockHolding[];
  portfolio_id?: number;
  amount?: number;
  total_amount?: number;
  result_status?: 'WIN' | 'LOSS';
  pnl?: number;
  strategy?: string | null;
  trend?: string | null;
  emotion?: string | null;
  [key: string]: unknown;
}


// Function to fetch real-time prices and update portfolio data
const updatePortfolioDataWithRealTimePrices = async (portfolios: ExtendedPortfolio[]) => {
  loadingPrices.value = true;
  
  try {
    // Collect all unique stock symbols from all portfolios
    const allSymbols = new Set<string>();
    portfolios.forEach(portfolio => {
      portfolio.stockHoldings?.forEach((holding: StockHolding) => {
        allSymbols.add(holding.symbol);
      });
    });
    
    if (allSymbols.size > 0) {
      // Fetch real-time prices
      const prices = await fetchLivePricesWithCache(Array.from(allSymbols));
      
      // Update each portfolio with real-time prices
      portfolios.forEach(portfolio => {
        if (portfolio.stockHoldings) {
          portfolio.stockHoldings.forEach((holding: StockHolding) => {
            const currentPrice = prices.get(holding.symbol);
            if (currentPrice && holding.quantity > 0) {
              // Recalculate value and profit based on real-time price
              const avgCost = holding.quantity > 0 ? (holding.value - holding.profit) / holding.quantity : 0;
              const metrics = calculateProfitLoss(holding.quantity, avgCost, currentPrice);
              
              holding.currentPrice = currentPrice;
              holding.value = metrics.value;
              holding.profit = metrics.totalPL;
            }
          });
          
          // Recalculate portfolio totals
          const totalValue = portfolio.stockHoldings.reduce((sum: number, stock: StockHolding) => sum + stock.value, 0);
          const totalProfit = portfolio.stockHoldings.reduce((sum: number, stock: StockHolding) => sum + stock.profit, 0);
          
          portfolio.totalValue = totalValue > 0 ? totalValue : Number(portfolio.current_balance || 0);
          portfolio.totalProfit = totalProfit;
        }
      });
    }
  } catch (error) {
    console.error('Error fetching real-time prices for analytics:', error);
  } finally {
    loadingPrices.value = false;
  }
  
  return portfolios;
};

const $q = useQuasar();
const portStore = usePortfolioStore();
const languageStore = useLanguageStore();

// State
const loadingPrices = ref(false);
const portfolioDataWithRealTimePrices = ref<ExtendedPortfolio[]>([]);
const loadingAI = ref(false);
const aiInsights = ref<AIInsights | null>(null);

// Total profit for summary
const totalProfit = computed(() => {
  return portfolioDataWithRealTimePrices.value.reduce((sum: number, p: ExtendedPortfolio) => sum + (p.totalProfit || 0), 0);
});

// Chart data
const portfolioGrowthData = ref<Array<{month: string; value: number}>>([]);
const stockGrowthData = ref<Array<{symbol: string; data: Array<{month: string; value: number}>}>>([]);
const allocationData = ref<Array<{symbol: string; value: number; percentage: number}>>([]);


// Computed properties for template
const allHoldings = computed<StockHolding[]>(() => {
  return portfolioDataWithRealTimePrices.value.flatMap((p: ExtendedPortfolio) => p.stockHoldings);
});

const profitableHoldings = computed<StockHolding[]>(() => {
  return allHoldings.value.filter((h: StockHolding) => h.profit > 0).slice(0, 5);
});

const underperformingHoldings = computed<StockHolding[]>(() => {
  return allHoldings.value.filter((h: StockHolding) => h.profit < 0).slice(0, 5);
});

// Chart options
const portfolioGrowthChartOptions = computed(() => ({
  chart: {
    type: 'line' as const,
    height: 350,
    background: 'transparent',
    toolbar: { show: false }
  },
  theme: { mode: 'dark' as const },
  stroke: { curve: 'smooth' as const, width: 3 },
  colors: ['#6366f1'],
  dataLabels: { enabled: false }, // 🔧 ปิดตัวเลขรกๆ บนกราฟ
  xaxis: {
    categories: portfolioGrowthData.value.map((d: { month: string; value: number }) => d.month),
    labels: { style: { colors: '#94a3b8' } }
  },
  yaxis: {
    labels: {
      style: { colors: '#94a3b8' },
      formatter: (val: number) => `$${Math.round(val).toLocaleString()}` // 🔧 ปัดเศษทศนิยมทิ้ง
    }
  },
  grid: { borderColor: '#334155', strokeDashArray: 3 },
  tooltip: {
    theme: 'dark' as const,
    y: { formatter: (val: number) => `$${Math.round(val).toLocaleString()}` } // 🔧 ปัดเศษทศนิยมใน Tooltip
  }
}));

const stockGrowthChartOptions = computed(() => ({
  chart: {
    type: 'bar' as const,
    height: 350,
    background: 'transparent',
    stacked: false,
    toolbar: { show: false }
  },
  theme: { mode: 'dark' as const },
  colors: ['#10b981', '#f59e0b', '#ef4444', '#6366f1', '#8b5cf6'],
  dataLabels: { enabled: false }, // 🔧 ปิดตัวเลขรกๆ ที่ทับกันบนแท่งกราฟ
  xaxis: {
    categories: stockGrowthData.value[0]?.data.map((d: { month: string; value: number }) => d.month) || [],
    labels: { style: { colors: '#94a3b8' } }
  },
  yaxis: {
    labels: {
      style: { colors: '#94a3b8' },
      formatter: (val: number) => `$${Math.round(val).toLocaleString()}` // 🔧 ปัดเศษทศนิยมทิ้ง
    }
  },
  grid: { borderColor: '#334155', strokeDashArray: 3 },
  tooltip: {
    theme: 'dark' as const,
    y: { formatter: (val: number) => `$${Math.round(val).toLocaleString()}` } // 🔧 ปัดเศษทศนิยมใน Tooltip
  },
  legend: { labels: { colors: '#94a3b8' } }
}));

const allocationChartOptions = computed(() => ({
  chart: {
    type: 'donut' as const,
    height: 350,
    background: 'transparent',
    toolbar: { show: false }
  },
  theme: { mode: 'dark' as const },
  colors: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'],
  labels: allocationData.value.map((d: { symbol: string; value: number; percentage: number }) => d.symbol),
  dataLabels: { 
    enabled: true, // กราฟโดนัทเปิดไว้ได้ แต่ให้โชว์แค่ % กลมๆ
    formatter: (val: number) => `${Math.round(val)}%`,
    dropShadow: { enabled: false }
  },
  plotOptions: { pie: { donut: { size: '70%' } } },
  tooltip: {
    theme: 'dark' as const,
    y: { formatter: (val: number) => `$${Math.round(val).toLocaleString()}` } // 🔧 ปัดเศษทศนิยม
  },
  legend: { position: 'bottom' as const, labels: { colors: '#94a3b8' } }
}));

// Generate mock chart data
const generateChartData = () => {
  const allHoldings = portfolioDataWithRealTimePrices.value.flatMap(p => p.stockHoldings);
  const totalValue = allHoldings.reduce((sum, h) => sum + h.value, 0);
  
  // Portfolio growth data (mock historical data)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  portfolioGrowthData.value = months.map((month, index) => ({
    month,
    value: totalValue * (0.7 + (index * 0.06) + Math.random() * 0.1)
  }));
  
  // Stock growth data (mock individual stock performance)
  stockGrowthData.value = allHoldings.slice(0, 5).map(holding => ({
    symbol: holding.symbol,
    data: months.map((month, index) => ({
      month,
      value: holding.value * (0.8 + (index * 0.04) + Math.random() * 0.2)
    }))
  }));
  
  // Asset allocation data
  allocationData.value = allHoldings.map(holding => ({
    symbol: holding.symbol,
    value: holding.value,
    percentage: (holding.value / totalValue) * 100
  }));
};

// TypeScript interfaces
interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

// Generate AI insights
const generateAIAnalysis = async () => {
  loadingAI.value = true;
  try {
    const allHoldings = portfolioDataWithRealTimePrices.value.flatMap(p => p.stockHoldings);
    if (allHoldings.length > 0) {
      // Call the real AI advisor service
      aiInsights.value = await generateAIInsights(allHoldings);
    }
  } catch (error: unknown) {
    console.error('Error generating AI insights:', error);
    const apiError = error as ApiError;
    $q.notify({
      type: 'negative',
      message: apiError.response?.data?.message || 'AI Analysis failed. Please try again later.',
      position: 'top'
    });
  } finally {
    loadingAI.value = false;
  }
};

onMounted(async () => {
  loadingPrices.value = true;
  try {
    await portStore.loadPortfolios();
    const ports = portStore.portfolios;

    const extPorts: ExtendedPortfolio[] = [];
    for (const port of ports) {
      const res = await api.get(`/stock-purchases/overview/portfolio/${port.id}`);
      const stocks = res.data.stocks || [];

      const stockHoldings: StockHolding[] = stocks.map((s: { symbol: string; name: string; shares: string | number; value: string | number; pl: string | number; current_price: string | number }) => ({
        symbol: s.symbol,
        name: s.name,
        quantity: Number(s.shares),
        value: Number(s.value),
        profit: Number(s.pl),
        currentPrice: Number(s.current_price)
      }));

      const totalValue = stockHoldings.reduce((sum: number, s: StockHolding) => sum + s.value, 0);
      const totalProfit = stockHoldings.reduce((sum: number, s: StockHolding) => sum + s.profit, 0);

      extPorts.push({
        ...port,
        stockHoldings,
        totalValue: totalValue > 0 ? totalValue : Number(port.current_balance || 0),
        totalProfit,
        topStocks: [...stockHoldings].sort((a: StockHolding, b: StockHolding) => b.value - a.value).slice(0, 2)
      });
    }

    const updatedPortfolios = await updatePortfolioDataWithRealTimePrices(extPorts);
    portfolioDataWithRealTimePrices.value = updatedPortfolios;
    generateChartData();
  } catch (error) {
    console.error("Failed to load analytics data", error);
  } finally {
    loadingPrices.value = false;
  }
});

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

// Helper functions for AI insights
const getConfidenceColor = (confidence: number): string => {
  if (confidence >= 80) return 'green';
  if (confidence >= 60) return 'orange';
  return 'red';
};

const getScoreClass = (score: number): string => {
  if (score >= 80) return 'high';
  if (score >= 60) return 'medium';
  return 'low';
};

const getScoreColor = (score: number): string => {
  if (score >= 80) return 'green';
  if (score >= 60) return 'orange';
  return 'red';
};

const getRiskColor = (risk: string): string => {
  switch (risk) {
    case 'conservative': return 'green';
    case 'moderate': return 'orange';
    case 'aggressive': return 'red';
    default: return 'grey';
  }
};

const getRiskDescription = (risk: string): string => {
  switch (risk) {
    case 'conservative': 
      return languageStore.isThai ? 'Low risk profile with stable, defensive positions.' : 'Low risk profile with stable, defensive positions.';
    case 'moderate': 
      return languageStore.isThai ? 'Balanced risk approach with mix of growth and stability.' : 'Balanced risk approach with mix of growth and stability.';
    case 'aggressive': 
      return languageStore.isThai ? 'High risk tolerance with growth-focused positions.' : 'High risk tolerance with growth-focused positions.';
    default: 
      return '';
  }
};
</script>

<template>
  <div class="analytics-container" :class="{ 'dark-theme': $q.dark.isActive }">
    <!-- Header -->
    <div class="analytics-header">
      <h1 class="analytics-title">
        {{ languageStore.isThai ? 'Advanced Portfolio Analytics' : 'Advanced Portfolio Analytics' }}
      </h1>
      <p class="analytics-subtitle">
        {{ languageStore.isThai ? 'Deep insights and AI-powered portfolio analysis' : 'Deep insights and AI-powered portfolio analysis' }}
      </p>
    </div>

    <!-- Summary Cards -->
    <div class="summary-section">
      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-icon total-portfolios">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
          </div>
          <div class="summary-content">
            <div class="summary-label">{{ languageStore.isThai ? 'Portfolios' : 'Portfolios' }}</div>
            <div class="summary-value">{{ portfolioDataWithRealTimePrices.length }}</div>
          </div>
        </div>
        
        <div class="summary-card">
          <div class="summary-icon total-value">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
          </div>
          <div class="summary-content">
            <div class="summary-label">{{ languageStore.isThai ? 'Total Value' : 'Total Value' }}</div>
            <div class="summary-value">
              {{ formatCurrency(portfolioDataWithRealTimePrices.reduce((sum, p) => sum + (p.totalValue ?? 0), 0)) }}
            </div>
          </div>
        </div>
        
        <div class="summary-card">
          <div class="summary-icon total-profit" :class="{ 'positive': (totalProfit ?? 0) >= 0, 'negative': (totalProfit ?? 0) < 0 }">
            <svg v-if="(totalProfit ?? 0) >= 0" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"></polyline><polyline points="16 17 22 17 22 11"></polyline></svg>
          </div>
          <div class="summary-content">
            <div class="summary-label">{{ languageStore.isThai ? 'Total P/L' : 'Total P/L' }}</div>
            <div class="summary-value" :class="{ 'positive': (totalProfit ?? 0) >= 0, 'negative': (totalProfit ?? 0) < 0 }">
              {{ (totalProfit ?? 0) >= 0 ? '+' : '' }}{{ formatCurrency(totalProfit ?? 0) }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Charts Section and other data-dependent sections -->
    <template v-if="allHoldings.length > 0">
      <div class="charts-section">
      <div class="charts-grid">
        <!-- Portfolio Growth Chart -->
        <div class="chart-card">
          <div class="chart-header">
            <h3 class="chart-title">{{ languageStore.isThai ? 'Portfolio Growth' : 'Portfolio Growth' }}</h3>
            <span class="chart-subtitle">{{ languageStore.isThai ? 'Monthly performance' : 'Monthly performance' }}</span>
          </div>
          <div class="chart-wrapper">
          <VueApexCharts
            type="line"
            height="350"
            :options="portfolioGrowthChartOptions"
            :series="[{ name: 'Portfolio Value', data: portfolioGrowthData.map(d => d.value) }]"
          />
          </div>
        </div>

        <!-- Stock Performance Chart -->
        <div class="chart-card">
          <div class="chart-header">
            <h3 class="chart-title">{{ languageStore.isThai ? 'Stock Performance' : 'Stock Performance' }}</h3>
            <span class="chart-subtitle">{{ languageStore.isThai ? 'Individual stock growth' : 'Individual stock growth' }}</span>
          </div>
          <div class="chart-wrapper">
          <VueApexCharts
            type="bar"
            height="350"
            :options="stockGrowthChartOptions"
            :series="stockGrowthData.map((stock: { symbol: string; data: Array<{ month: string; value: number }> }) => ({ name: stock.symbol, data: stock.data.map((d: { month: string; value: number }) => d.value) }))"
          />
          </div>
        </div>

        <!-- Asset Allocation Chart -->
        <div class="chart-card">
          <div class="chart-header">
            <h3 class="chart-title">{{ languageStore.isThai ? 'Asset Allocation' : 'Asset Allocation' }}</h3>
            <span class="chart-subtitle">{{ languageStore.isThai ? 'Portfolio distribution' : 'Portfolio distribution' }}</span>
          </div>
          <div class="chart-wrapper">
          <VueApexCharts
            type="donut"
            height="350"
            :options="allocationChartOptions"
            :series="allocationData.map((d: { symbol: string; value: number; percentage: number }) => d.value)"
          />
          </div>
        </div>
      </div>
    </div>

    <!-- Profit vs Loss Categorization -->
    <div v-if="allHoldings.length > 0" class="performance-section">
      <div class="section-header">
        <h2 class="section-title">{{ languageStore.isThai ? 'Performance Analysis' : 'Performance Analysis' }}</h2>
        <p class="section-subtitle">{{ languageStore.isThai ? 'Categorized holdings by performance' : 'Categorized holdings by performance' }}</p>
      </div>
      
      <div class="performance-grid">
        <!-- Top Performers -->
        <div class="performance-card performers">
          <div class="performance-header">
            <div class="performance-icon positive">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>
            </div>
            <div>
              <h3 class="performance-title">{{ languageStore.isThai ? 'Top Performers' : 'Top Performers' }}</h3>
              <p class="performance-subtitle">{{ languageStore.isThai ? 'Stocks with positive returns' : 'Stocks with positive returns' }}</p>
            </div>
          </div>
          
          <div class="performance-list">
            <div 
              v-for="holding in profitableHoldings" 
              :key="holding.symbol"
              class="performance-item"
            >
              <div class="stock-info">
                <span class="stock-symbol">{{ holding.symbol }}</span>
                <span class="stock-shares">{{ holding.quantity.toLocaleString() }} {{ languageStore.isThai ? 'shares' : 'shares' }}</span>
              </div>
              <div class="stock-metrics">
                <div class="stock-price">{{ formatCurrency(holding.currentPrice || 0) }}</div>
                <div class="stock-pl positive">
                  +{{ formatCurrency(holding.profit) }}
                  <span class="pl-percent">+{{ ((holding.profit / (holding.value - holding.profit)) * 100).toFixed(1) }}%</span>
                </div>
              </div>
            </div>
            <div v-if="profitableHoldings.length === 0" class="empty-state">
              {{ languageStore.isThai ? 'No profitable positions yet' : 'No profitable positions yet' }}
            </div>
          </div>
        </div>

        <!-- Underperformers -->
        <div class="performance-card underperformers">
          <div class="performance-header">
            <div class="performance-icon negative">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"></polyline><polyline points="16 17 22 17 22 11"></polyline></svg>
            </div>
            <div>
              <h3 class="performance-title">{{ languageStore.isThai ? 'Needs Attention' : 'Needs Attention' }}</h3>
              <p class="performance-subtitle">{{ languageStore.isThai ? 'Stocks with negative returns' : 'Stocks with negative returns' }}</p>
            </div>
          </div>
          
          <div class="performance-list">
            <div 
              v-for="holding in underperformingHoldings" 
              :key="holding.symbol"
              class="performance-item"
            >
              <div class="stock-info">
                <span class="stock-symbol">{{ holding.symbol }}</span>
                <span class="stock-shares">{{ holding.quantity.toLocaleString() }} {{ languageStore.isThai ? 'shares' : 'shares' }}</span>
              </div>
              <div class="stock-metrics">
                <div class="stock-price">{{ formatCurrency(holding.currentPrice || 0) }}</div>
                <div class="stock-pl negative">
                  {{ formatCurrency(holding.profit) }}
                  <span class="pl-percent">{{ ((holding.profit / (holding.value - holding.profit)) * 100).toFixed(1) }}%</span>
                </div>
              </div>
            </div>
            <div v-if="underperformingHoldings.length === 0" class="empty-state">
              {{ languageStore.isThai ? 'No losing positions' : 'No losing positions' }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- AI Portfolio Advisor Section -->
    <div v-if="allHoldings.length > 0" class="ai-section">
      <div class="ai-header">
        <div class="ai-title-section">
          <div class="ai-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path></svg>
          </div>
          <div>
            <h2 class="ai-title">AI Portfolio Advisor</h2>
            <p class="ai-subtitle">{{ languageStore.isThai ? 'Intelligent portfolio analysis and recommendations' : 'Intelligent portfolio analysis and recommendations' }}</p>
          </div>
        </div>
        
        <q-btn
          v-if="!aiInsights"
          color="primary"
          :label="languageStore.isThai ? 'Generate AI Analysis' : 'Generate AI Analysis'"
          :loading="loadingAI"
          @click="generateAIAnalysis"
          class="ai-generate-btn"
          icon="auto_awesome"
        />
      </div>

      <!-- AI Loading State -->
      <div v-if="loadingAI" class="ai-loading">
        <div class="loading-content">
          <q-spinner size="40px" color="primary" />
          <p class="loading-text">{{ languageStore.isThai ? 'AI is analyzing your portfolio...' : 'AI is analyzing your portfolio...' }}</p>
        </div>
      </div>

      <!-- AI Insights Results -->
      <div v-else-if="aiInsights" class="ai-insights">
        <!-- Overall Advice -->
        <div class="ai-card overall-advice premium-ai-card">
          <div class="ai-card-header">
            <h3 class="ai-card-title">{{ languageStore.isThai ? 'Overall Assessment' : 'Overall Assessment' }}</h3>
            <q-icon name="lightbulb" color="primary" size="20px" />
          </div>
          <p class="ai-card-content">{{ aiInsights.overallAdvice }}</p>
        </div>

        <!-- Timeframe Recommendations -->
        <div class="ai-recommendations">
          <h3 class="ai-section-title">{{ languageStore.isThai ? 'Investment Timeframe Recommendations' : 'Investment Timeframe Recommendations' }}</h3>
          
          <div class="recommendations-grid">
            <!-- Long-term Holdings -->
            <div class="recommendation-card long-term premium-ai-card">
              <div class="recommendation-header">
                <q-icon name="schedule" color="green" size="24px" />
                <h4 class="recommendation-title">{{ languageStore.isThai ? 'Long-term Holdings' : 'Long-term Holdings' }}</h4>
              </div>
              <div class="recommendation-list">
                <div 
                  v-for="rec in aiInsights.timeframeRecommendations.filter(r => r.timeframe === 'long-term')" 
                  :key="rec.symbol"
                  class="recommendation-item"
                >
                  <div class="rec-header">
                    <span class="rec-symbol">{{ rec.symbol }}</span>
                    <q-badge :color="getConfidenceColor(rec.confidence)" :label="`${rec.confidence}% confidence`" />
                  </div>
                  <p class="rec-reasoning">{{ rec.reasoning }}</p>
                  <div class="rec-risk">
                    <q-icon name="shield" size="16px" />
                    <span>{{ rec.riskLevel }} risk</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Short-term Holdings -->
            <div class="recommendation-card short-term premium-ai-card">
              <div class="recommendation-header">
                <q-icon name="bolt" color="orange" size="24px" />
                <h4 class="recommendation-title">{{ languageStore.isThai ? 'Short-term Holdings' : 'Short-term Holdings' }}</h4>
              </div>
              <div class="recommendation-list">
                <div 
                  v-for="rec in aiInsights.timeframeRecommendations.filter(r => r.timeframe === 'short-term')" 
                  :key="rec.symbol"
                  class="recommendation-item"
                >
                  <div class="rec-header">
                    <span class="rec-symbol">{{ rec.symbol }}</span>
                    <q-badge :color="getConfidenceColor(rec.confidence)" :label="`${rec.confidence}% confidence`" />
                  </div>
                  <p class="rec-reasoning">{{ rec.reasoning }}</p>
                  <div class="rec-risk">
                    <q-icon name="warning" size="16px" />
                    <span>{{ rec.riskLevel }} risk</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Portfolio Health Analysis -->
        <div class="portfolio-health">
          <h3 class="ai-section-title">{{ languageStore.isThai ? 'Portfolio Health Analysis' : 'Portfolio Health Analysis' }}</h3>
          
          <div class="health-cards">
            <!-- Diversification Score -->
            <div class="health-card">
              <div class="health-header">
                <h4 class="health-title">{{ languageStore.isThai ? 'Diversification Score' : 'Diversification Score' }}</h4>
                <div class="health-score" :class="getScoreClass(aiInsights.portfolioHealth.diversificationScore)">
                  {{ aiInsights.portfolioHealth.diversificationScore }}/100
                </div>
              </div>
              <q-linear-progress 
                :value="aiInsights.portfolioHealth.diversificationScore / 100" 
                :color="getScoreColor(aiInsights.portfolioHealth.diversificationScore)"
                size="8px"
                rounded
              />
            </div>

            <!-- Risk Assessment -->
            <div class="health-card">
              <div class="health-header">
                <h4 class="health-title">{{ languageStore.isThai ? 'Risk Assessment' : 'Risk Assessment' }}</h4>
                <q-badge 
                  :color="getRiskColor(aiInsights.portfolioHealth.riskAssessment)" 
                  :label="aiInsights.portfolioHealth.riskAssessment"
                />
              </div>
              <p class="health-description">{{ getRiskDescription(aiInsights.portfolioHealth.riskAssessment) }}</p>
            </div>

            <!-- Concentration Risk -->
            <div class="health-card full-width">
              <div class="health-header">
                <h4 class="health-title">{{ languageStore.isThai ? 'Concentration Analysis' : 'Concentration Analysis' }}</h4>
              </div>
              <p class="health-description">{{ aiInsights.portfolioHealth.concentrationRisk }}</p>
            </div>
          </div>

          <!-- Recommendations -->
          <div class="health-recommendations">
            <h4 class="recommendations-subtitle">{{ languageStore.isThai ? 'Recommendations' : 'Recommendations' }}</h4>
            <ul class="recommendations-list">
              <li v-for="(rec, index) in aiInsights.portfolioHealth.recommendations" :key="index">
                {{ rec }}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
    </template>

    <!-- Empty State -->
    <div v-else class="empty-analytics-state">
      <div class="empty-state-content">
        <q-icon 
          name="bar_chart" 
          size="64px" 
          color="primary" 
          class="q-mb-md"
        />
        <h3 class="empty-state-title">
          {{ languageStore.isThai ? 'No trading data available' : 'No trading data available' }}
        </h3>
        <p class="empty-state-description">
          {{ languageStore.isThai ? 'Record your first stock purchase to unlock advanced analytics and AI insights.' : 'Record your first stock purchase to unlock advanced analytics and AI insights.' }}
        </p>
        <q-btn
          color="primary"
          icon="add"
          :label="languageStore.isThai ? 'Record First Trade' : 'Record First Trade'"
          @click="void $router.push('/Record')"
          class="q-mt-lg"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ... */
/* =========================================
   MODERN FIN-TECH CSS VARIABLES (LIGHT/DARK THEME)
   ========================================= */
.analytics-container {
  --bg-page: #f8fafc;
  --bg-card: #ffffff;
  --bg-card-soft: #f1f5f9;
  --bg-subtle: #f8fafc;
  --bg-hover: #f1f5f9;
  --text-primary: #0f172a;
  --text-secondary: #64748b;
  --text-muted: #94a3b8;
  --border-color: #e2e8f0;
  
  --primary-accent: #4f46e5;
  --primary-hover: #4338ca;
  --profit-color: #10b981;
  --profit-bg: rgba(16, 185, 129, 0.15);
  --loss-color: #ef4444;
  --loss-bg: rgba(239, 68, 68, 0.15);
  
  --icon-port-bg: #e0e7ff;
  --icon-port-color: #4338ca;
  --icon-val-bg: #f3e8ff;
  --icon-val-color: #7e22ce;
  --icon-perf-bg: #dcfce7;
  --icon-perf-color: #16a34a;
  --icon-attn-bg: #fee2e2;
  --icon-attn-color: #dc2626;
  
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 15px -3px rgb(0 0 0 / 0.03), 0 2px 6px -2px rgb(0 0 0 / 0.02);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.05), 0 4px 6px -2px rgb(0 0 0 / 0.03);
  --shadow-hover: 0 20px 25px -5px rgb(0 0 0 / 0.08), 0 8px 10px -6px rgb(0 0 0 / 0.04);
  
  --gradient-primary: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  --gradient-success: linear-gradient(135deg, #10b981 0%, #059669 100%);
  --gradient-danger: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  
  --border-radius: 16px;
  --border-radius-lg: 20px;
  --transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
  color: var(--text-primary);
  transition: var(--transition);
  background: var(--bg-page);
}

.analytics-container.dark-theme {
  --bg-page: #0f172a;
  --bg-card: #1e293b;
  --bg-card-soft: #334155;
  --bg-subtle: #0f172a;
  --bg-hover: #334155;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #334155;
  --profit-bg: rgba(16, 185, 129, 0.15);
  --loss-bg: rgba(239, 68, 68, 0.15);
  --icon-port-bg: rgba(67, 56, 202, 0.2);
  --icon-port-color: #818cf8;
  --icon-val-bg: rgba(126, 34, 206, 0.2);
  --icon-val-color: #c084fc;
  --icon-perf-bg: rgba(22, 163, 74, 0.2);
  --icon-perf-color: #4ade80;
  --icon-attn-bg: rgba(220, 38, 38, 0.2);
  --icon-attn-color: #f87171;
  --shadow-md: 0 4px 15px -3px rgb(0 0 0 / 0.4), 0 2px 6px -2px rgb(0 0 0 / 0.5);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -2px rgb(0 0 0 / 0.4);
  --shadow-hover: 0 20px 25px -5px rgb(0 0 0 / 0.6), 0 8px 10px -6px rgb(0 0 0 / 0.5);
}

/* =========================================
   MODERN FIN-TECH LAYOUT & COMPONENTS
   ========================================= */

/* Page Header */
.analytics-header {
  text-align: center;
  margin-bottom: 48px;
  position: relative;
}

.analytics-title {
  font-size: 40px;
  font-weight: 800;
  color: var(--text-primary);
  margin: 0 0 16px 0;
  letter-spacing: -0.025em;
  background: var(--gradient-primary);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.analytics-subtitle {
  font-size: 18px;
  color: var(--text-secondary);
  margin: 0;
  font-weight: 500;
}

/* Empty Analytics State */
.empty-analytics-state {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 48px 24px;
  margin-bottom: 48px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
}

.empty-state-content {
  text-align: center;
  max-width: 400px;
}

.empty-state-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 16px 0;
}

.empty-state-description {
  font-size: 16px;
  color: var(--text-secondary);
  margin: 0 0 24px 0;
  line-height: 1.6;
}

/* Summary Section */
.summary-section {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 32px;
  margin-bottom: 48px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.summary-section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.2), transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.summary-section:hover::before {
  opacity: 1;
}

.summary-section:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.summary-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 32px 0;
  letter-spacing: -0.025em;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px;
  background: var(--bg-card-soft);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.summary-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.2), transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.summary-card:hover::before {
  opacity: 1;
}

.summary-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.summary-icon {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: var(--transition);
}

.summary-card:hover .summary-icon {
  transform: scale(1.1);
}

.summary-content {
  flex: 1;
  min-width: 0;
}

.summary-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  margin: 0 0 8px 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.summary-value {
  font-size: 28px;
  font-weight: 800;
  color: var(--text-primary);
  margin: 0;
  letter-spacing: -0.025em;
  line-height: 1.1;
}

.summary-value.positive {
  color: var(--profit-color);
  background: linear-gradient(135deg, var(--profit-color), #059669);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.summary-value.negative {
  color: var(--loss-color);
  background: linear-gradient(135deg, var(--loss-color), #dc2626);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* Charts Section */
.charts-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 32px;
  margin-bottom: 48px;
}

.chart-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.chart-wrapper {
  padding: 16px;
  background: var(--bg-card-soft);
  border-radius: var(--border-radius);
  border: 1px solid var(--border-color);
  margin-top: 16px;
}

.chart-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.2), transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.chart-card:hover::before {
  opacity: 1;
}

.chart-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.chart-header {
  margin-bottom: 24px;
}

.chart-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 8px 0;
  letter-spacing: -0.025em;
}

.chart-subtitle {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
  font-weight: 500;
}

/* Performance Cards */
.performance-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 32px;
  margin-bottom: 48px;
}

.performance-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 32px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.performance-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.2), transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.performance-card:hover::before {
  opacity: 1;
}

.performance-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.performance-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.performance-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: var(--transition);
}

.performance-card:hover .performance-icon {
  transform: scale(1.1);
}

.performance-icon.positive {
  background: var(--icon-perf-bg);
  color: var(--icon-perf-color);
}

.performance-icon.negative {
  background: var(--icon-attn-bg);
  color: var(--icon-attn-color);
}

.performance-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 4px 0;
  letter-spacing: -0.025em;
}

.performance-subtitle {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
  font-weight: 500;
}

.performance-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.performance-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: var(--bg-card-soft);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  transition: var(--transition);
}

.performance-item:hover {
  background: var(--bg-hover);
  transform: translateY(-2px);
}

.stock-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stock-symbol {
  font-size: 16px;
  font-weight: 700;
  color: var(--primary-accent);
}

.stock-shares {
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: 500;
}

.stock-metrics {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.stock-price {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.stock-pl {
  font-size: 14px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 4px;
}

.stock-pl.positive {
  color: var(--profit-color);
}

.stock-pl.negative {
  color: var(--loss-color);
}

.pl-percent {
  font-size: 12px;
  opacity: 0.8;
}

/* AI Insights Section */
.ai-section {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 32px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.ai-section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.2), transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.ai-section:hover::before {
  opacity: 1;
}

.ai-section:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.ai-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.ai-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  letter-spacing: -0.025em;
}

.ai-generate-btn {
  background: var(--gradient-primary) !important;
  border-radius: var(--border-radius) !important;
  font-weight: 700 !important;
  padding: 12px 24px !important;
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.ai-generate-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.6s ease;
}

.ai-generate-btn:hover::before {
  left: 100%;
}

.ai-generate-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.ai-content {
  display: grid;
  gap: 24px;
}

.ai-card {
  background: var(--bg-card-soft);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 24px;
  transition: var(--transition);
}

.ai-card:hover {
  background: var(--bg-hover);
  transform: translateY(-2px);
}

.ai-card-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 16px 0;
  letter-spacing: -0.025em;
}

.ai-metric {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.ai-metric-label {
  font-size: 14px;
  color: var(--text-secondary);
  font-weight: 500;
}

.ai-metric-value {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
}

.ai-metric-value.high {
  color: var(--profit-color);
}

.ai-metric-value.medium {
  color: #f59e0b;
}

.ai-metric-value.low {
  color: var(--loss-color);
}

.ai-recommendations {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ai-recommendation {
  padding: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.5;
}

/* Recommendation Cards */
.recommendation-card {
  background: var(--bg-card-soft, #334155);
  border: 1px solid var(--border-color, #475569);
  border-radius: var(--border-radius);
  padding: 20px;
  transition: var(--transition);
}

.recommendation-card:hover {
  background: var(--bg-hover, #475569);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.recommendation-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.recommendation-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary, #f8fafc);
  margin: 0;
}

.recommendation-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.recommendation-item {
  padding: 12px;
  background: var(--bg-card, #1e293b);
  border: 1px solid var(--border-color, #475569);
  border-radius: 8px;
  transition: var(--transition);
}

.recommendation-item:hover {
  background: var(--bg-hover, #334155);
}

.rec-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.rec-symbol {
  font-weight: 700;
  color: var(--primary-accent, #6366f1);
}

.rec-confidence {
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 12px;
  background: var(--bg-card-soft, #334155);
  color: var(--text-secondary, #94a3b8);
}

.rec-reason {
  font-size: 14px;
  color: var(--text-secondary, #94a3b8);
  line-height: 1.4;
}

/* Health Cards */
.health-card {
  background: var(--bg-card-soft, #334155);
  border: 1px solid var(--border-color, #475569);
  border-radius: var(--border-radius);
  padding: 20px;
  transition: var(--transition);
}

.health-card:hover {
  background: var(--bg-hover, #475569);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.health-card.full-width {
  grid-column: 1 / -1;
}

.health-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.health-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary, #f8fafc);
  margin: 0;
}

.health-score {
  font-size: 18px;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 16px;
}

.health-score.high {
  background: var(--profit-bg, rgba(16, 185, 129, 0.2));
  color: var(--profit-color, #10b981);
}

.health-score.medium {
  background: rgba(245, 158, 11, 0.2);
  color: #f59e0b;
}

.health-score.low {
  background: var(--loss-bg, rgba(239, 68, 68, 0.2));
  color: var(--loss-color, #ef4444);
}

.health-description {
  font-size: 14px;
  color: var(--text-secondary, #94a3b8);
  line-height: 1.5;
  margin: 0;
}

.health-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.health-recommendations {
  margin-top: 24px;
}

.recommendations-subtitle {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary, #f8fafc);
  margin: 0 0 12px 0;
}

.recommendations-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.recommendations-list li {
  padding: 8px 0;
  color: var(--text-secondary, #94a3b8);
  line-height: 1.5;
  position: relative;
  padding-left: 20px;
}

.recommendations-list li::before {
  content: '>';
  position: absolute;
  left: 0;
  color: var(--primary-accent, #6366f1);
  font-weight: 700;
}

.recommendations-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: 24px;
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 40px;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
}

/* Loading States */
.loading-spinner {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px;
}

.loading-spinner :deep(.q-spinner) {
  color: var(--primary-accent) !important;
}

/* Responsive Design */
@media (max-width: 1024px) {
  .charts-section {
    grid-template-columns: 1fr;
  }
  
  .performance-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .analytics-container {
    padding: 16px;
  }
  
  .analytics-title {
    font-size: 32px;
  }
  
  .analytics-subtitle {
    font-size: 16px;
  }
  
  .summary-section {
    padding: 24px;
    margin-bottom: 32px;
  }
  
  .summary-title {
    font-size: 20px;
  }
  
  .summary-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .summary-card {
    padding: 20px;
  }
  
  .summary-value {
    font-size: 24px;
  }
  
  .chart-card {
    padding: 24px;
  }
  
  .chart-title {
    font-size: 18px;
  }
  
  .performance-card {
    padding: 24px;
  }
  
  .performance-title {
    font-size: 18px;
  }
  
  .performance-item {
    padding: 12px;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .stock-metrics {
    align-items: flex-start;
  }
  
  .ai-section {
    padding: 24px;
  }
  
  .ai-title {
    font-size: 20px;
  }
  
  .ai-generate-btn {
    padding: 10px 20px !important;
    font-size: 14px !important;
  }
}

@media (max-width: 480px) {
  .analytics-container {
    padding: 12px;
  }
  
  .analytics-title {
    font-size: 28px;
  }
  
  .summary-section {
    padding: 20px;
  }
  
  .summary-card {
    padding: 16px;
  }
  
  .summary-value {
    font-size: 20px;
  }
  
  .chart-card {
    padding: 20px;
  }
  
  .performance-card {
    padding: 20px;
  }
  
  .ai-section {
    padding: 20px;
  }
  
  .ai-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }
  
  .ai-generate-btn {
    width: 100%;
  }
}

.portfolio-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.portfolio-name {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  max-width: 60%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.portfolio-value {
  text-align: right;
}

.value-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.value-amount {
  display: block;
  font-size: 20px;
  font-weight: 800;
  color: var(--text-primary);
}

.portfolio-metrics {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding: 16px;
  background: var(--bg-subtle);
  border-radius: 12px;
}

.metric-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.metric-item:last-child {
  align-items: flex-end;
}

.metric-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.metric-value {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
}

.pl-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 6px;
  font-size: 15px;
  font-weight: 700;
}
.pl-badge.positive { background: var(--profit-bg); color: var(--profit-color); }
.pl-badge.negative { background: var(--loss-bg); color: var(--loss-color); }

.top-stocks {
  margin-top: auto;
  padding-top: 20px;
  border-top: 1px dashed var(--border-color);
}

.top-stocks-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-secondary);
  margin: 0 0 16px 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.top-stocks-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.top-stock-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border-radius: 8px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  transition: background 0.2s;
}

.top-stock-item:hover {
  background: var(--bg-hover);
}

.stock-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 50%;
}

.stock-symbol {
  font-weight: 700;
  color: var(--text-primary);
  font-size: 15px;
}

.stock-name {
  font-size: 12px;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stock-metrics {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.stock-quantity {
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: 500;
}

.stock-value {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
}

.empty-state {
  font-size: 14px;
  color: var(--text-secondary);
  font-style: italic;
  text-align: center;
  padding: 16px;
}

/* =========================================
   BUTTONS
   ========================================= */
.show-more-container {
  text-align: center;
  margin: 40px 0;
}

.btn-outline {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 28px;
  background: transparent;
  color: var(--text-primary);
  border: 2px solid var(--border-color);
  border-radius: 9999px; /* Pill shape */
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-outline:hover {
  border-color: var(--text-primary);
  background: var(--bg-hover);
}

/* =========================================
   RESPONSIVE
   ========================================= */
@media (max-width: 768px) {
  .analytics-container {
    padding: 16px;
  }
  .portfolio-grid {
    grid-template-columns: 1fr;
  }
  .summary-section {
    padding: 20px;
  }
  .summary-card {
    padding: 16px;
  }
  .premium-card {
    padding: 20px;
  }
}
</style>