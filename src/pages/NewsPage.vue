<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useLanguageStore } from 'stores/LanguageStore';
import { useJournalStore } from 'stores/JournalStore';
import { usePortfolioStore } from 'stores/PortfolioStore';
import { fetchLivePricesWithCache } from 'src/utils/marketData';
import { api } from 'boot/axios';

interface NewsArticle extends ArticleSymbolData {
  id: string;
  headline: string;
  summary: string;
  source: string;
  url?: string;
  datetime?: number;
  image?: string;
  related?: string[] | string;
  category?: string;
  sector?: string;
  importance?: 'HIGH' | 'MEDIUM' | 'LOW';
  sentiment?: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  aiSummary?: string;
  publishedAt: Date | string;
}

interface ArticleSymbolData {
  relatedSymbols?: string[];
  related?: string[] | string;
  [key: string]: unknown; // Allow other properties
}

const $q = useQuasar();
const languageStore = useLanguageStore();
const journalStore = useJournalStore();
const portStore = usePortfolioStore();

// Tab state
const activeTab = ref('market');

// News data
const marketNews = ref<NewsArticle[]>([]);
const portfolioNews = ref<NewsArticle[]>([]);
const loading = ref(false);
const portfolioLoading = ref(false);

// Filter state
const selectedSector = ref('');
const selectedImportance = ref('');
const selectedSentiment = ref('');

// Bookmarking state
const savedArticles = ref<Set<string>>(new Set());

// Filter options
const sectors = [
  { label: languageStore.isThai ? 'All' : 'All', value: '' },
  { label: languageStore.isThai ? 'Technology' : 'Technology', value: 'Technology' },
  { label: languageStore.isThai ? 'Healthcare' : 'Healthcare', value: 'Healthcare' },
  { label: languageStore.isThai ? 'Energy' : 'Energy', value: 'Energy' },
  { label: languageStore.isThai ? 'Finance' : 'Finance', value: 'Finance' },
  { label: languageStore.isThai ? 'Consumer' : 'Consumer', value: 'Consumer' },
  { label: languageStore.isThai ? 'Industrial' : 'Industrial', value: 'Industrial' },
  { label: languageStore.isThai ? 'Real Estate' : 'Real Estate', value: 'RealEstate' },
  { label: languageStore.isThai ? 'Materials' : 'Materials', value: 'Materials' },
  { label: languageStore.isThai ? 'Utilities' : 'Utilities', value: 'Utilities' },
  { label: languageStore.isThai ? 'Telecommunication' : 'Telecommunication', value: 'Telecommunication' },
  { label: languageStore.isThai ? 'General' : 'General', value: 'General' }
];

const importanceOptions = [
  { label: languageStore.isThai ? 'All' : 'All', value: '' },
  { label: languageStore.isThai ? 'High' : 'High', value: 'HIGH' },
  { label: languageStore.isThai ? 'Medium' : 'Medium', value: 'MEDIUM' },
  { label: languageStore.isThai ? 'Low' : 'Low', value: 'LOW' }
];

const sentimentOptions = [
  { label: languageStore.isThai ? 'All' : 'All', value: '' },
  { label: languageStore.isThai ? 'Bullish' : 'Bullish', value: 'BULLISH' },
  { label: languageStore.isThai ? 'Bearish' : 'Bearish', value: 'BEARISH' },
  { label: languageStore.isThai ? 'Neutral' : 'Neutral', value: 'NEUTRAL' }
];

// Extract symbols from portfolio holdings
const portfolioSymbols = ref<string[]>([]);

// Live prices data
const livePrices = ref<Map<string, number>>(new Map());

// Helper function to get primary symbol from article
const getPrimarySymbol = (article: ArticleSymbolData | null | undefined): string | null => {
  if (!article) return null;
  if (article.relatedSymbols && Array.isArray(article.relatedSymbols) && article.relatedSymbols.length > 0) {
    return article.relatedSymbols[0] || null;
  }
  if (article.related && Array.isArray(article.related) && article.related.length > 0) {
    return article.related[0] || null;
  }
  if (typeof article.related === 'string' && article.related.trim() !== '') {
    return article.related;
  }
  return null;
};
// Universal avatar text logic
const getAvatarText = (article: NewsArticle | undefined): string => {
  const sym = getPrimarySymbol(article);
  if (sym) return sym.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase();
  if (article?.source) return article.source.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase();
  return 'NWS';
};

// Extract portfolio symbols from stock-purchases API
const extractPortfolioSymbols = async (): Promise<boolean> => {
  if (!portStore.activePortfolio) {
    return false;
  }

  try {
    const response = await api.get('/stock-purchases/overview/portfolio/' + portStore.activePortfolio.id);
    
    if (response.data && response.data.stocks && Array.isArray(response.data.stocks)) {
      const symbols = response.data.stocks
        .map((stock: { stock_symbol?: string; symbol?: string }) => stock.stock_symbol || stock.symbol)
        .filter((symbol: string) => symbol && symbol.trim() !== '') as string[];
      
      // Get unique symbols
      const uniqueSymbols = [...new Set(symbols)] as string[];
      portfolioSymbols.value = uniqueSymbols;
      
      return uniqueSymbols.length > 0;
    }
    
    return false;
  } catch (error) {
    console.error('Error extracting portfolio symbols:', error);
    portfolioSymbols.value = [];
    return false;
  }
};

// Filtered news based on active tab and filters
const filteredNews = computed(() => {
  const newsData = activeTab.value === 'market' ? marketNews.value : portfolioNews.value;
  
  return newsData.filter(article => {
    if (selectedSector.value && article.sector !== selectedSector.value) return false;
    if (selectedImportance.value && article.importance !== selectedImportance.value) return false;
    if (selectedSentiment.value && article.sentiment !== selectedSentiment.value) return false;
    return true;
  });
});

// Load market news
const loadMarketNews = async () => {
  loading.value = true;
  try {
    const response = await api.get('/news/market');
    if (response.data.success) {
      marketNews.value = response.data.data;
      
      // Extract symbols from first 10 articles for live prices
      const symbols = new Set<string>();
      response.data.data.slice(0, 10).forEach((article: NewsArticle) => {
        const sym = getPrimarySymbol(article);
        if (sym) symbols.add(sym);
      });
      
      // Fetch live prices for extracted symbols
      if (symbols.size > 0) {
        const symbolArray = Array.from(symbols);
        const prices = await fetchLivePricesWithCache(symbolArray);
        livePrices.value = new Map([...livePrices.value, ...prices]);
      }
    } else {
      throw new Error(response.data.error);
    }
  } catch (error) {
    console.error('Error loading market news:', error);
    $q.notify({
      type: 'negative',
      message: languageStore.isThai ? 'Failed to load market news' : 'Failed to load market news',
      position: 'top'
    });
  } finally {
    loading.value = false;
  }
};

// Load portfolio news
const loadPortfolioNews = async () => {
  // First extract portfolio symbols
  const hasSymbols = await extractPortfolioSymbols();
  
  if (!hasSymbols || portfolioSymbols.value.length === 0) {
    $q.notify({
      type: 'info',
      message: languageStore.isThai ? 'No stocks found in portfolio' : 'No stocks found in portfolio',
      position: 'top'
    });
    return;
  }

  portfolioLoading.value = true;
  try {
    const response = await api.post('/news/portfolio', {
      symbols: portfolioSymbols.value
    });
    
    if (response.data.success) {
      portfolioNews.value = response.data.data;
      
      // Extract symbols from portfolio news for live prices
      const symbols = new Set<string>();
      response.data.data.forEach((article: NewsArticle) => {
        const sym = getPrimarySymbol(article);
        if (sym) symbols.add(sym);
      });
      
      // Fetch live prices for extracted symbols
      if (symbols.size > 0) {
        const symbolArray = Array.from(symbols);
        const prices = await fetchLivePricesWithCache(symbolArray);
        livePrices.value = new Map([...livePrices.value, ...prices]);
      }
    } else {
      throw new Error(response.data.error);
    }
  } catch (error) {
    console.error('Error loading portfolio news:', error);
    $q.notify({
      type: 'negative',
      message: languageStore.isThai ? 'Failed to load portfolio news' : 'Failed to load portfolio news',
      position: 'top'
    });
  } finally {
    portfolioLoading.value = false;
  }
};

// Watch for tab changes
watch(activeTab, (newTab) => {
  if (newTab === 'portfolio' && portfolioNews.value.length === 0) {
    void loadPortfolioNews();
  }
});

// Handle image error
const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement;
  target.src = 'https://ui-avatars.com/api/?name=NEWS&background=cbd5e1&color=fff&bold=true';
};

// Toggle bookmark function
// Watch for portfolio changes to refresh portfolio news
watch(() => portStore.activePortfolio, (newPortfolio, oldPortfolio) => {
  if (newPortfolio && newPortfolio.id !== oldPortfolio?.id) {
    // If user is on portfolio tab and portfolio changed, reload the news
    if (activeTab.value === 'portfolio') {
      portfolioNews.value = []; // Clear existing news
      void loadPortfolioNews();
    }
  }
}, { deep: true });

// Format date
const formatDate = (date: Date) => {
  return new Date(date).toLocaleDateString(languageStore.isThai ? 'th-TH' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Get sentiment color
const getSentimentColor = (sentiment: string) => {
  switch (sentiment) {
    case 'BULLISH': return 'positive';
    case 'BEARISH': return 'negative';
    case 'NEUTRAL': return 'info';
    default: return 'grey';
  }
};

// Get importance color
const getImportanceColor = (importance: string) => {
  switch (importance) {
    case 'HIGH': return 'warning';
    case 'MEDIUM': return 'primary';
    case 'LOW': return 'grey';
    default: return 'grey';
  }
};

// Clear filters
const clearFilters = () => {
  selectedSector.value = '';
  selectedImportance.value = '';
  selectedSentiment.value = '';
};

onMounted(() => {
  if (portStore.portfolios.length === 0) {
    void portStore.loadPortfolios();
  }
  const activePort = portStore.activePortfolio;
  if (activePort) {
    void journalStore.loadDataForPortfolio(
      activePort.id,
      activePort.initial_balance,
      activePort.current_balance,
    );
  }
  void loadMarketNews();
});

</script>

<template>
  <div class="news-container" :class="{ 'dark-theme': $q.dark.isActive }">
    <!-- Header -->
    <div class="news-header">
      <div class="page-header-content">
        <h1 class="news-title">
          {{ languageStore.isThai ? 'AI-Enhanced Market News' : 'AI-Enhanced Market News' }}
        </h1>
        <p class="news-subtitle">
          {{ languageStore.isThai ? 'Intelligent news analysis powered by AI' : 'Intelligent news analysis powered by AI' }}
        </p>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs-container">
      <q-tabs
        v-model="activeTab"
        dense
        :dark="$q.dark.isActive"
        class="news-tabs"
        indicator-color="primary"
        active-color="primary"
        align="justify"
        narrow-indicator
      >
        <q-tab name="market" :label="languageStore.isThai ? 'Market News' : 'Market News'" />
        <q-tab name="portfolio" :label="languageStore.isThai ? 'My Portfolio News' : 'My Portfolio News'" />
      </q-tabs>
    </div>

    <!-- Filters -->
    <div class="filters-section">
      <div class="filters-row">
        <div class="filter-group">
          <label class="filter-label">{{ languageStore.isThai ? 'Sector' : 'Sector' }}</label>
          <q-select
            v-model="selectedSector"
            :options="sectors"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            outlined
            dense
            :dark="$q.dark.isActive"
            options-dense
            class="filter-select"
          />
        </div>
        
        <div class="filter-group">
          <label class="filter-label">{{ languageStore.isThai ? 'Importance' : 'Importance' }}</label>
          <q-select
            v-model="selectedImportance"
            :options="importanceOptions"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            outlined
            dense
            :dark="$q.dark.isActive"
            options-dense
            class="filter-select"
          />
        </div>
        
        <div class="filter-group">
          <label class="filter-label">{{ languageStore.isThai ? 'Sentiment' : 'Sentiment' }}</label>
          <q-select
            v-model="selectedSentiment"
            :options="sentimentOptions"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            outlined
            dense
            :dark="$q.dark.isActive"
            options-dense
            class="filter-select"
          />
        </div>
        
        <q-btn
          @click="clearFilters"
          color="grey-7"
          icon="clear"
          :label="languageStore.isThai ? 'Clear' : 'Clear'"
          flat
          dense
          class="clear-btn"
        />
        
        <q-btn
          @click="activeTab === 'market' ? loadMarketNews() : loadPortfolioNews()"
          :loading="activeTab === 'market' ? loading : portfolioLoading"
          :disable="activeTab === 'market' ? loading : portfolioLoading"
          color="primary"
          icon="refresh"
          :label="activeTab === 'market' ? 
            (loading ? (languageStore.isThai ? 'Loading...' : 'Loading...') : (languageStore.isThai ? 'Refresh Market' : 'Refresh Market')) :
            (portfolioLoading ? (languageStore.isThai ? 'Loading...' : 'Loading...') : (languageStore.isThai ? 'Refresh Portfolio' : 'Refresh Portfolio'))"
          class="refresh-btn"
          no-caps
        />
      </div>
    </div>

    <!-- News List -->
    <div class="news-list">
      <div 
        v-for="article in filteredNews" 
        :key="article.id"
        class="news-item premium-card"
        :class="{ bookmarked: savedArticles.has(article.id) }"
      >
        <div class="news-content">
          <!-- AI Badges -->
          <div class="ai-badges">
            <q-badge 
              :color="getSentimentColor(article.sentiment || 'NEUTRAL')"
              :label="article.sentiment"
              class="ai-badge"
            />
            <q-badge 
              :color="getImportanceColor(article.importance || 'LOW')"
              :label="article.importance"
              class="ai-badge"
            />
            <q-badge 
              color="secondary"
              :label="article.sector"
              class="ai-badge"
            />
          </div>

          <!-- Article Header -->
          <div class="article-header-row">
            <q-avatar size="56px" class="news-source-logo shadow-2">
              <img 
                :src="`https://ui-avatars.com/api/?name=${getAvatarText(article)}&background=random&color=fff&bold=true&format=svg`" 
                @error="handleImageError" 
              />
            </q-avatar>

            <div class="article-header-text">
              <h3 class="article-title">{{ article.headline }}</h3>

              <div class="article-meta">
                <span class="article-source">
                  <q-icon name="public" size="14px" class="q-mr-xs" />
                  {{ article.source }}
                </span>
                <span class="article-date">
                  <q-icon name="schedule" size="14px" class="q-mr-xs" />
                  {{ formatDate(new Date(article.publishedAt)) }}
                </span>

                <div v-if="getPrimarySymbol(article)" class="stock-snapshot-pill">
                </div>
                <template v-else>
                  <div class="stock-price-placeholder">
                    {{ languageStore.isThai ? 'กำลังราคา' : 'Loading...' }}
                  </div>
                </template>
              </div>
            </div>
          </div>
          <div class="ai-summary">
            <div class="ai-summary-label">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
              </svg>
              {{ languageStore.isThai ? 'AI Insight' : 'AI Insight' }}
            </div>
            <p class="ai-summary-text">{{ article.aiSummary }}</p>
          </div>

          <!-- Article Summary -->
          <p class="article-summary">
            {{ article.summary }}
          </p>

          <!-- Related Symbols -->
          <div v-if="article.related && article.related.length > 0" class="related-symbols">
            <span class="related-label">{{ languageStore.isThai ? 'Related:' : 'Related:' }}</span>
            <span 
              v-for="symbol in article.related" 
              :key="symbol"
              class="symbol-tag"
            >
              {{ symbol }}
            </span>
          </div>
        </div>
        
        <!-- Article Actions -->
        <div class="article-actions">
          <a 
            v-if="article.url"
            :href="article.url"
            target="_blank"
            class="read-more-btn"
          >
            {{ languageStore.isThai ? 'Read Full Story' : 'Read Full Story' }}
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </a>
        </div>
      </div>
      
      <!-- Empty State -->
      <div v-if="filteredNews.length === 0 && !(activeTab === 'market' ? loading : portfolioLoading)" class="empty-state premium-card">
        <div class="empty-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"></path>
            <path d="M18 14h-8"></path>
            <path d="M15 18h-5"></path>
            <path d="M10 6h8v4h-8V6Z"></path>
          </svg>
        </div>
        <h3>{{ languageStore.isThai ? 'No news found' : 'No news found' }}</h3>
        <p>{{ languageStore.isThai ? 'Try adjusting your filters or check back later.' : 'Try adjusting your filters or check back later.' }}</p>
      </div>
      
      <!-- Loading State -->
      <div v-if="activeTab === 'market' ? loading : portfolioLoading" class="loading-state premium-card">
        <div class="loading-spinner-lg"></div>
        <p>{{ languageStore.isThai ? 'Fetching AI-enhanced news...' : 'Fetching AI-enhanced news...' }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* =========================================
   MODERN FIN-TECH CSS VARIABLES (LIGHT/DARK THEME)
   ========================================= */
.news-container {
  --bg-page: #f8fafc;
  --bg-card: #ffffff;
  --bg-card-soft: #f1f5f9;
  --bg-hover: #f8fafc;
  --bg-input: #f8fafc;
  --text-primary: #0f172a;
  --text-secondary: #64748b;
  --text-muted: #94a3b8;
  --border-color: #e2e8f0;
  
  --primary-accent: #4f46e5;
  --primary-hover: #4338ca;
  --success-color: #10b981;
  --warning-color: #f59e0b;
  --danger-color: #ef4444;
  --info-color: #3b82f6;
  
  --ai-badge-bg: #e0f2fe;
  --ai-badge-text: #0369a1;
  --ai-summary-bg: #f0f9ff;
  --ai-summary-border: #0ea5e9;
  --ai-summary-text: #0284c7;
  
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 15px -3px rgb(0 0 0 / 0.03), 0 2px 6px -2px rgb(0 0 0 / 0.02);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.05), 0 4px 6px -2px rgb(0 0 0 / 0.03);
  --shadow-hover: 0 20px 25px -5px rgb(0 0 0 / 0.08), 0 8px 10px -6px rgb(0 0 0 / 0.04);
  
  --gradient-primary: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  --gradient-success: linear-gradient(135deg, #10b981 0%, #059669 100%);
  --gradient-warning: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  --gradient-danger: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  --gradient-info: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  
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

.news-container.dark-theme {
  --bg-page: #0f172a;
  --bg-card: #1e293b;
  --bg-card-soft: #334155;
  --bg-hover: #334155;
  --bg-input: #0f172a;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #334155;
  --ai-badge-bg: #334155;
  --ai-badge-text: #cbd5e1;
  --ai-summary-bg: rgba(14, 165, 233, 0.1);
  --ai-summary-border: #0ea5e9;
  --ai-summary-text: #7dd3fc;
  --shadow-md: 0 4px 15px -3px rgb(0 0 0 / 0.4), 0 2px 6px -2px rgb(0 0 0 / 0.5);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -2px rgb(0 0 0 / 0.4);
  --shadow-hover: 0 20px 25px -5px rgb(0 0 0 / 0.6), 0 8px 10px -6px rgb(0 0 0 / 0.5);
}

/* =========================================
   MODERN FIN-TECH LAYOUT & COMPONENTS
   ========================================= */

/* Page Header */
.news-header {
  margin-bottom: 40px;
  position: relative;
}

.page-header-content {
  text-align: center;
  margin-bottom: 32px;
}

.article-title-wrapper {
  text-align: left;
  padding-right: 40px; /* Prevent overlap with absolute bookmark button */
  margin-bottom: 16px;
}

.article-header-row {
  display: flex;
  gap: 20px;
  align-items: flex-start;
  position: relative;
  width: 100%;
  text-align: left;
  padding-right: 40px; /* Space for bookmark button */
  margin-bottom: 16px;
}

.news-source-logo {
  flex-shrink: 0;
  border-radius: 12px; /* Slight square looks more modern than full circle */
}

.article-header-text {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.article-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  line-height: 1.4;
  text-align: left;
}

.article-meta {
  display: flex;
  gap: 16px;
  color: var(--text-muted);
  font-size: 13px;
  align-items: center;
  flex-wrap: wrap;
}

.stock-snapshot-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-card-soft);
  border: 1px solid var(--border-color);
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
}

.stock-symbol-text { color: var(--text-secondary); }
.stock-price-text { color: var(--primary-accent); }

.bookmark-btn {
  position: absolute;
  top: -8px;
  right: 0;
  z-index: 10;
}


.news-title {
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

.news-subtitle {
  font-size: 18px;
  color: var(--text-secondary);
  margin: 0;
  font-weight: 500;
}

/* Tabs */
.tabs-container {
  margin-bottom: 32px;
}

.news-tabs {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 6px;
  box-shadow: var(--shadow-sm);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.news-tabs::before {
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

.news-tabs:hover::before {
  opacity: 1;
}

.news-tabs:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

/* Filters Section */
.filters-section {
  margin-bottom: 40px;
}

.filters-row {
  display: flex;
  gap: 20px;
  align-items: flex-end;
  flex-wrap: wrap;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.filters-row::before {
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

.filters-row:hover::before {
  opacity: 1;
}

.filters-row:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  min-width: 180px;
}

.filter-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.filter-select {
  min-width: 160px;
  border-radius: var(--border-radius) !important;
  border: 1px solid var(--border-color) !important;
  transition: var(--transition);
}

.filter-select:focus {
  border-color: var(--primary-accent) !important;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1) !important;
}

.clear-btn {
  height: 44px;
  align-self: flex-end;
  border-radius: var(--border-radius) !important;
  font-weight: 600 !important;
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.clear-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.1), transparent);
  transition: left 0.6s ease;
}

.clear-btn:hover::before {
  left: 100%;
}

.clear-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.refresh-btn {
  height: 44px;
  align-self: flex-end;
  border-radius: var(--border-radius) !important;
  font-weight: 600 !important;
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.refresh-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.1), transparent);
  transition: left 0.6s ease;
}

.refresh-btn:hover::before {
  left: 100%;
}

.refresh-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

/* News Cards */
.news-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.premium-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.premium-card::before {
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

.premium-card:hover::before {
  opacity: 1;
}

.premium-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.news-item {
  padding: 32px;
  display: flex;
  justify-content: space-between;
  align-items: stretch;
  gap: 32px;
}

.news-item:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
  border-color: var(--primary-accent);
}

.news-item.bookmarked {
  border-color: var(--primary-accent);
  box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.1);
}

.bookmark-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 10;
  transition: all 0.3s ease;
}

.bookmark-btn:hover {
  transform: scale(1.1);
}

.stock-snapshot {
  display: flex;
  align-items: center;
  gap: 12px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05));
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  padding: 8px 12px;
  margin-top: 8px;
  position: relative;
  overflow: hidden;
}

.stock-snapshot::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(45deg, transparent, rgba(255, 255, 255, 0.1), transparent);
  z-index: -1;
}

.stock-logo {
  border-radius: 50%;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.stock-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.stock-symbol {
  font-weight: 700;
  color: var(--q-dark-text);
  font-size: 14px;
}

.stock-price {
  font-weight: 600;
  color: var(--primary-accent);
  font-size: 16px;
}

.stock-price-placeholder {
  color: var(--q-dark-text-secondary);
  font-size: 14px;
  font-style: italic;
}

.news-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.article-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  line-height: 1.3;
  letter-spacing: -0.025em;
}

.news-headline:hover {
  color: var(--primary-accent);
  transition: var(--transition);
}

.article-summary {
  font-size: 16px;
  color: var(--text-secondary) !important;
  margin: 0;
  line-height: 1.6;
}

.news-summary {
  font-size: 16px;
  color: var(--text-secondary) !important;
  margin: 0;
  line-height: 1.6;
}

.news-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.news-source {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
}

.news-date {
  font-size: 14px;
  color: var(--text-muted);
}

/* AI Badge - Modern Pill Tags */
.ai-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  background: var(--ai-badge-bg);
  color: var(--ai-badge-text);
  border-radius: 9999px !important;
  font-size: 11px !important;
  font-weight: bold !important;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  transition: var(--transition);
  border: 1px solid transparent;
}

.ai-badge:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

/* AI Summary */
.ai-summary {
  margin-top: 20px;
  padding: 20px;
  background: var(--ai-summary-bg);
  border: 1px solid var(--ai-summary-border);
  border-radius: var(--border-radius);
  position: relative;
  overflow: hidden;
}

.ai-summary::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(14, 165, 233, 0.3), transparent);
  opacity: 0.5;
}

.ai-summary-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--ai-summary-text);
  margin: 0 0 12px 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.ai-summary-text {
  font-size: 14px;
  color: var(--text-primary) !important;
  margin: 0;
  line-height: 1.6;
}

/* News Image */
.news-image {
  width: 200px;
  height: 140px;
  border-radius: var(--border-radius);
  object-fit: cover;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
}

.news-image:hover {
  transform: scale(1.05);
  box-shadow: var(--shadow-hover);
}

/* Badges */
.news-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sentiment-badge {
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  transition: var(--transition);
}

.sentiment-badge.bullish {
  background: rgba(16, 185, 129, 0.15);
  color: var(--success-color);
  border: 1px solid var(--success-color);
}

.sentiment-badge.bearish {
  background: rgba(239, 68, 68, 0.15);
  color: var(--danger-color);
  border: 1px solid var(--danger-color);
}

.sentiment-badge.neutral {
  background: rgba(59, 130, 246, 0.15);
  color: var(--info-color);
  border: 1px solid var(--info-color);
}

.importance-badge {
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  transition: var(--transition);
}

.importance-badge.high {
  background: rgba(245, 158, 11, 0.15);
  color: var(--warning-color);
  border: 1px solid var(--warning-color);
}

.importance-badge.medium {
  background: rgba(79, 70, 229, 0.15);
  color: var(--primary-accent);
  border: 1px solid var(--primary-accent);
}

.importance-badge.low {
  background: rgba(156, 163, 175, 0.15);
  color: var(--text-muted);
  border: 1px solid var(--text-muted);
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 80px 24px;
  color: var(--text-secondary);
}

.empty-state-icon {
  font-size: 64px;
  color: var(--text-muted);
  margin-bottom: 16px;
}

.empty-state-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.empty-state-text {
  font-size: 16px;
  color: var(--text-secondary);
  margin: 0 0 24px 0;
  line-height: 1.5;
}

/* Loading State */
.loading-state {
  text-align: center;
  padding: 80px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.loading-spinner-lg {
  width: 48px;
  height: 48px;
  border: 4px solid var(--border-color);
  border-top: 4px solid var(--primary-accent);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Responsive Design */
@media (max-width: 1024px) {
  .news-item {
    flex-direction: column;
    gap: 20px;
  }
  
  .news-image {
    width: 100%;
    height: 200px;
  }
}

@media (max-width: 768px) {
  .news-container {
    padding: 16px;
  }
  
  .news-title {
    font-size: 28px;
  }
  
  .filters-row {
    padding: 20px;
    gap: 16px;
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-group {
    flex: 1;
    min-width: 200px;
  }
  
  .filter-select {
    width: 100% !important;
  }
  
  .news-item {
    padding: 24px;
  }
  
  .news-headline {
    font-size: 18px;
  }
  
  .news-summary {
    font-size: 15px;
  }
  
  .clear-btn,
  .refresh-btn {
    height: 40px;
    font-size: 14px !important;
  }
}

@media (max-width: 480px) {
  .news-container {
    padding: 12px;
  }
  
  .news-title {
    font-size: 24px;
  }
  
  .filters-row {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }
  
  .filter-group {
    min-width: auto;
  }
  
  .filter-select {
    width: 100% !important;
  }
  
  .news-item {
    padding: 20px;
  }
  
  .news-headline {
    font-size: 16px;
  }
  
  .news-summary {
    font-size: 14px;
  }
  
  .news-meta {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .news-badges {
    width: 100%;
    justify-content: flex-start;
  }
  
  .clear-btn,
  .refresh-btn {
    width: 100%;
  }
}
</style>