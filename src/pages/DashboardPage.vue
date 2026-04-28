<template>
  <div class="dashboard-container" :class="{ 'dark-theme': $q.dark.isActive }">
    <CommandPalette />
    <div class="dashboard-header">
      <h1 class="dashboard-title">
        {{ languageStore.isThai ? 'แดชบอร์ด' : 'Dashboard' }}
      </h1>
      
      <div class="header-actions">
          <q-btn 
            flat 
            round 
            :icon="settingsStore.isPrivacyMode ? 'visibility_off' : 'visibility'" 
            @click="settingsStore.togglePrivacy" 
            :color="settingsStore.isPrivacyMode ? 'negative' : 'grey-7'" 
            class="q-mr-sm transition-theme"
          >
            <q-tooltip>{{ languageStore.isThai ? 'โหมดส่วนตัว' : 'Toggle Privacy Mode' }}</q-tooltip>
          </q-btn>

          <q-btn 
            outline 
            color="primary" 
            class="q-mr-md shadow-2" 
            @click="settingsStore.toggleCommandPalette" 
            no-caps
            style="border-radius: 9999px;"
          >
            <q-icon name="search" class="q-mr-sm" size="xs" /> 
            {{ languageStore.isThai ? 'ค้นหา' : 'Search' }}
            <q-badge color="primary" class="q-ml-sm text-weight-bold" rounded>Ctrl K</q-badge>
          </q-btn>

        <button @click="navigateToPage('Portfolio')" class="btn-create-portfolio">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          {{ languageStore.isThai ? 'จัดการพอร์ตฟอลิโอ' : 'Manage Portfolios' }}
        </button>
        
        <div class="user-info">
          <div class="user-avatar">
            {{ (authStore.user?.display_name || authStore.user?.email || 'U').charAt(0).toUpperCase() }}
          </div>
          <span class="user-name">{{ authStore.user?.display_name || authStore.user?.email }}</span>
        </div>
      </div>
    </div>

    <div class="stock-overview">
      <div class="overview-cards">
        <div class="overview-card total-value">
          <div class="card-header">
            <h3>{{ languageStore.isThai ? 'เงินทุนทั้งหมด (Total Value)' : 'Total Portfolio Value' }}</h3>
          </div>
          <div class="card-value" v-if="!isLoading">
            {{ settingsStore.isPrivacyMode ? '***' : '$' + totalStockValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
          </div>
          <q-skeleton type="text" class="text-h3" width="60%" :dark="$q.dark.isActive" animation="pulse" />
        </div>
        
        <div class="overview-card total-profit" :class="{ 'negative': totalProfit < 0 }">
          <div class="card-header">
            <h3>{{ languageStore.isThai ? 'กำไร/ขาดทุนรวม (Total P/L)' : 'Total Profit/Loss' }}</h3>
          </div>
          <div class="card-value" v-if="!isLoading">
            <span v-if="settingsStore.isPrivacyMode">***</span>
            <span v-else>{{ totalProfit >= 0 ? '+' : '-' }}${{ Math.abs(totalProfit).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}</span>
          </div>
          <q-skeleton type="text" class="text-h3" width="60%" :dark="$q.dark.isActive" animation="pulse" />
        </div>

        <div class="overview-card">
          <div class="card-header">
            <h3>{{ languageStore.isThai ? 'จำนวนหุ้นที่ถือครอง' : 'Total Assets Held' }}</h3>
          </div>
          <div class="card-value" v-if="!isLoading">
            {{ stockHoldings.length }} <span style="font-size: 16px; color: var(--text-secondary);">{{ languageStore.isThai ? 'ตัว' : 'Assets' }}</span>
          </div>
          <q-skeleton type="text" class="text-h3" width="60%" :dark="$q.dark.isActive" animation="pulse" />
        </div>
      </div>
    </div>

    <div class="stock-holdings-section">
      <div class="holdings-container">
        <div class="pie-chart-container premium-card">
          <h3>{{ languageStore.isThai ? 'สัดส่วนการลงทุน (Asset Allocation)' : 'Asset Allocation' }}</h3>
          <div class="pie-chart-wrapper" v-if="!isLoading">
            <div class="pie-chart-visual" :style="{ background: pieChartGradient }"></div>
            
            <div class="pie-legend">
              <div 
                v-for="(stock, index) in pieChartData" 
                :key="stock.name"
                class="legend-item"
              >
                <div class="legend-color" :style="{ background: getColor(index) }"></div>
                <div class="legend-info">
                  <div class="legend-name">{{ stock.name }}</div>
                  <div class="legend-value">{{ stock.percentage }}%</div>
                </div>
              </div>
              <div v-if="pieChartData.length === 0" class="empty-state-text">
                {{ languageStore.isThai ? 'ยังไม่มีข้อมูลการถือครอง' : 'No holdings data available' }}
              </div>
            </div>
          </div>
          <div v-else class="flex flex-center q-pa-xl">
            <q-skeleton type="QAvatar" size="220px" :dark="$q.dark.isActive" animation="pulse" />
          </div>
        </div>

        <div class="holdings-list premium-card">
          <div class="flex justify-between items-center q-mb-md">
            <h3 class="q-ma-none">{{ languageStore.isThai ? 'หุ้นที่ถือครองปัจจุบัน (Current Holdings)' : 'Current Holdings' }}</h3>
            <q-badge v-if="usingRealPrices" color="positive" class="q-pa-sm" :dark="$q.dark.isActive">
              <q-icon name="wifi" color="white" class="q-mr-xs" :dark="$q.dark.isActive" /> {{ languageStore.isThai ? 'ดึงราคาจริง (Real-time)' : 'Live Prices' }}
            </q-badge>
            <q-badge v-else color="warning" class="q-pa-sm text-black" :dark="$q.dark.isActive">
              <q-icon name="warning" color="black" class="q-mr-xs" :dark="$q.dark.isActive" /> {{ languageStore.isThai ? 'ราคาจำลอง (Mock)' : 'Mock Prices' }}
            </q-badge>
          </div>
          
          <div class="holdings-table-wrapper">
            <div class="holdings-table">
              <div class="table-header">
                <div class="header-cell">{{ languageStore.isThai ? 'หุ้น' : 'Asset' }}</div>
                <div class="header-cell text-right">{{ languageStore.isThai ? 'จำนวน' : 'Shares' }}</div>
                <div class="header-cell text-right">{{ languageStore.isThai ? 'ต้นทุน' : 'Avg Cost' }}</div>
                <div class="header-cell text-right">{{ languageStore.isThai ? 'ราคาปัจจุบัน' : 'Current Price' }}</div>
                <div class="header-cell text-right">{{ languageStore.isThai ? 'กำไร/ขาดทุน' : 'P/L' }}</div>
              </div>
              
              <div class="table-body" v-if="!isLoading">
                <div v-if="stockHoldings.length === 0" class="empty-state-table">
                  {{ languageStore.isThai ? 'ไม่พบข้อมูลสินทรัพย์ เริ่มต้นโดยการเพิ่มรายการใหม่' : 'No assets found. Start by adding a new record.' }}
                </div>
                
                <div 
                  v-for="stock in stockHoldings" 
                  :key="stock.symbol"
                  class="table-row"
                >
                  <div class="stock-cell">
                    <div class="stock-symbol">{{ stock.symbol }}</div>
                    <div class="stock-name" :title="stock.name">{{ stock.name }}</div>
                  </div>
                  <div class="quantity-cell justify-end">{{ stock.shares.toLocaleString() }}</div>
                  <div class="value-cell justify-end">${{ stock.avg_cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}</div>
                  
                  <div class="value-cell justify-end text-weight-bold" :class="stock.current_price > stock.avg_cost ? 'text-positive' : 'text-negative'">
                    ${{ stock.current_price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
                  </div>
                  
                  <div class="profit-cell justify-end" :class="{ 'negative': stock.profit < 0 }">
                    <span class="pl-badge">
                      {{ stock.profit >= 0 ? '+' : '-' }}${{ Math.abs(stock.profit).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
                    </span>
                  </div>
                </div>
              </div>
              <div v-else class="skeleton-table-wrapper q-pa-md">
                <q-skeleton type="rect" height="40px" class="q-mb-sm" :dark="$q.dark.isActive" animation="pulse" />
                <q-skeleton type="rect" height="40px" class="q-mb-sm" :dark="$q.dark.isActive" animation="pulse" />
                <q-skeleton type="rect" height="40px" class="q-mb-sm" :dark="$q.dark.isActive" animation="pulse" />
                <q-skeleton type="rect" height="40px" :dark="$q.dark.isActive" animation="pulse" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { usePortfolioStore } from 'stores/PortfolioStore';
import { useAuthStore } from 'stores/AuthStore';
import { useLanguageStore } from 'stores/LanguageStore';
import { useSettingsStore } from 'stores/SettingsStore';
import CommandPalette from 'components/CommandPalette.vue';
import { fetchLivePricesWithCache } from 'src/utils/marketData';
import { api } from 'src/boot/axios'; // 1. 1 portfolio.สำหรับดึง API ราคาหุ้นภายนอก

const router = useRouter();
const $q = useQuasar();
const portStore = usePortfolioStore();
const authStore = useAuthStore();
const languageStore = useLanguageStore();
const settingsStore = useSettingsStore();

const isLoading = ref(true);
const usingRealPrices = ref(false);

interface Holding {
  symbol: string;
  name: string;
  shares: number;
  avg_cost: number;
  current_price: number;
  value: number;
  profit: number;
}

interface StockPurchase {
  symbol: string;
  name: string;
  shares: number;
  avg_cost: number;
  current_price: number;
  value: number;
  pl: number;
  pl_percent: number;
}

const stockHoldings = ref<Holding[]>([]);

// ฟังก์ชันสำหรับจัดกลุ่มหุ้นและคำนวณต้นทุนเฉลี่ย
const loadDashboardData = async () => {
  isLoading.value = true;
  try {
    // 1. ดึงพอร์ตทั้งหมด
    await portStore.loadPortfolios();
    const portfolios = portStore.portfolios;
    
    // 2. ดึงข้อมูลหุ้นจากทุกพอร์ตมารวมกัน
    const allPurchases: StockPurchase[] = [];
    for (const port of portfolios) {
      try {
        const res = await api.get(`/stock-purchases/overview/portfolio/${port.id}`);
        if (res.data && res.data.stocks) {
          allPurchases.push(...res.data.stocks);
        }
      } catch (e) {
        console.error(`Failed to load port ${port.id}`, e);
      }
    }

    // 3. รวมหุ้นตัวเดียวกันเข้าด้วยกัน (Aggregate) และคำนวณต้นทุนเฉลี่ยใหม่
    const aggregated = new Map<string, Holding>();
    
    allPurchases.forEach(stock => {
      const shares = Number(stock.shares);
      const cost = Number(stock.avg_cost);
      
      if (aggregated.has(stock.symbol)) {
        const existing = aggregated.get(stock.symbol)!;
        const totalShares = existing.shares + shares;
        // สูตรต้นทุนเฉลี่ย = (เงินทุนเดิม + เงินทุนใหม่) / จำนวนหุ้นทั้งหมด
        const totalCost = (existing.shares * existing.avg_cost) + (shares * cost);
        
        existing.avg_cost = totalShares > 0 ? (totalCost / totalShares) : 0;
        existing.shares = totalShares;
      } else {
        aggregated.set(stock.symbol, {
          symbol: stock.symbol,
          name: stock.name,
          shares: shares,
          avg_cost: cost,
          current_price: Number(stock.current_price), // ราคาเริ่มต้นจาก Backend (Mock)
          value: 0,
          profit: 0
        });
      }
    });

    const holdingsArray = Array.from(aggregated.values());

    // 4. 🔥 ดึงราคาหุ้นแบบเรียลไทม์จาก API (Real-time Prices)
    await fetchRealTimePrices(holdingsArray);

    // 5. คำนวณมูลค่าและกำไรขั้นสุดท้าย
    holdingsArray.forEach(h => {
      h.value = h.shares * h.current_price;
      h.profit = (h.current_price - h.avg_cost) * h.shares;
    });

    // เรียงตามมูลค่าที่ถือครองจากมากไปน้อย
    stockHoldings.value = holdingsArray.sort((a, b) => b.value - a.value);

  } catch (error) {
    console.error('Error loading dashboard data:', error);
  } finally {
    isLoading.value = false;
  }
};

// -------------------------------------------------------------
// 1. 1 portfolio. Real-time Market Data API
// -------------------------------------------------------------
const fetchRealTimePrices = async (holdingsArray: Holding[]) => {
  const symbols = holdingsArray.map(h => h.symbol);
  
  if (symbols.length === 0) {
    usingRealPrices.value = false;
    return;
  }

  try {
    usingRealPrices.value = true;
    const prices = await fetchLivePricesWithCache(symbols);
    
    // Update holdings with real-time prices
    holdingsArray.forEach(stock => {
      const price = prices.get(stock.symbol);
      if (price) {
        stock.current_price = price;
      }
    });
  } catch (error) {
    console.error('Error fetching real-time prices:', error);
    usingRealPrices.value = false;
  }
};
// -------------------------------------------------------------

// คำนวณมูลค่ารวม
const totalStockValue = computed(() => {
  return stockHoldings.value.reduce((sum, stock) => sum + stock.value, 0);
});

// คำนวณกำไร/ขาดทุนรวม
const totalProfit = computed(() => {
  return stockHoldings.value.reduce((sum, stock) => sum + stock.profit, 0);
});

// ข้อมูลสำหรับกราฟวงกลม
const pieChartData = computed(() => {
  if (stockHoldings.value.length === 0 || totalStockValue.value === 0) return [];
  
  return stockHoldings.value.map(stock => ({
    name: stock.symbol,
    value: stock.value,
    percentage: ((stock.value / totalStockValue.value) * 100).toFixed(2)
  }));
});

// ฟังก์ชันสร้างสี
const getColor = (index: number): string => {
  const colors = [
    '#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
    '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b'
  ];
  return colors[index % colors.length] || '#6366f1';
};

// วาดกราฟวงกลม
const pieChartGradient = computed(() => {
  if (pieChartData.value.length === 0) return 'conic-gradient(var(--border-color) 0deg, var(--border-color) 360deg)';
  
  let currentAngle = 0;
  const gradients = pieChartData.value.map((stock, index) => {
    const startAngle = currentAngle;
    const angle = (Number(stock.percentage) / 100) * 360;
    currentAngle += angle;
    return `${getColor(index)} ${startAngle}deg ${currentAngle}deg`;
  });
  
  return `conic-gradient(${gradients.join(', ')})`;
});

const navigateToPage = (page: string) => {
  void router.push(`/${page}`);
};

onMounted(() => {
  languageStore.initializeLanguage();
  void loadDashboardData();
});
</script>

<style scoped>
/* =========================================
   MODERN FIN-TECH CSS VARIABLES (LIGHT/DARK THEME)
   ========================================= */
.dashboard-container {
  --bg-main: transparent;
  --bg-page: #f8fafc;
  --bg-card: #ffffff;
  --bg-hover: #f8fafc;
  --bg-card-soft: #f1f5f9;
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

.dashboard-container.dark-theme {
  --bg-page: #0f172a;
  --bg-card: #1e293b;
  --bg-hover: #334155;
  --bg-card-soft: #334155;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #334155;
  --profit-bg: rgba(16, 185, 129, 0.15);
  --loss-bg: rgba(239, 68, 68, 0.15);
  --shadow-md: 0 4px 15px -3px rgb(0 0 0 / 0.4), 0 2px 6px -2px rgb(0 0 0 / 0.5);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -2px rgb(0 0 0 / 0.4);
  --shadow-hover: 0 20px 25px -5px rgb(0 0 0 / 0.6), 0 8px 10px -6px rgb(0 0 0 / 0.5);
}

/* =========================================
   LAYOUT & COMPONENTS
   ========================================= */
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
  flex-wrap: wrap;
  gap: 16px;
}

.dashboard-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.025em;
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.btn-create-portfolio {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--gradient-primary);
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 9999px;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.btn-create-portfolio::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.6s ease;
}

.btn-create-portfolio:hover::before {
  left: 100%;
}

.btn-create-portfolio:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-left: 24px;
  border-left: 1px solid var(--border-color);
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--primary-accent);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 16px;
}

.user-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

/* Premium Card Style - Modern FinTech */
.premium-card, .dashboard-card, .overview-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 28px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.premium-card::before, .overview-card::before {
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

.premium-card:hover::before, .overview-card:hover::before {
  opacity: 1;
}

.overview-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.premium-card:hover, .overview-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.card-header h3 {
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  margin: 0 0 16px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-value {
  font-size: 36px;
  font-weight: 800 !important;
  color: var(--text-primary);
  letter-spacing: -0.025em !important;
  line-height: 1.1;
  margin-bottom: 8px;
}

.overview-card.total-profit.negative .card-value {
  color: var(--loss-color);
  background: linear-gradient(135deg, var(--loss-color), #dc2626);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.overview-card.total-profit:not(.negative) .card-value {
  color: var(--profit-color);
  background: linear-gradient(135deg, var(--profit-color), #059669);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.text-positive { color: var(--profit-color) !important; }
.text-negative { color: var(--loss-color) !important; }

/* Modern Badge Styles */
.q-badge {
  border-radius: 9999px !important;
  font-weight: 700 !important;
  font-size: 12px !important;
  padding: 6px 12px !important;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border: 1px solid transparent;
  transition: var(--transition);
}

.q-badge.text-positive {
  background: var(--profit-bg) !important;
  color: var(--profit-color) !important;
  border-color: var(--profit-color) !important;
}

.q-badge.text-negative {
  background: var(--loss-bg) !important;
  color: var(--loss-color) !important;
  border-color: var(--loss-color) !important;
}

.q-badge.bg-positive {
  background: var(--gradient-success) !important;
  border: 1px solid rgba(16, 185, 129, 0.3) !important;
  box-shadow: 0 0 20px rgba(16, 185, 129, 0.2) !important;
}

.q-badge.bg-warning {
  background: linear-gradient(135deg, #f59e0b, #d97706) !important;
  border: 1px solid rgba(245, 158, 11, 0.3) !important;
  box-shadow: 0 0 20px rgba(245, 158, 11, 0.2) !important;
}

/* Holdings Section */
.stock-holdings-section {
  margin-bottom: 24px;
  margin-top: 32px;
}

.holdings-container {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 24px;
  align-items: start;
}

.premium-card h3 {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 20px 0;
}

/* Chart */
.pie-chart-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
}

.pie-chart-visual {
  position: relative;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: var(--border-color);
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.05);
}

.pie-legend {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  max-height: 200px;
  overflow-y: auto;
  padding-right: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--bg-hover);
}

.legend-color {
  width: 14px;
  height: 14px;
  border-radius: 4px;
}

.legend-info {
  display: flex;
  justify-content: space-between;
  flex: 1;
  font-size: 14px;
}

.legend-name {
  color: var(--text-primary);
  font-weight: 600;
}

.legend-value {
  color: var(--text-secondary);
  font-weight: 500;
}

/* Table */
.holdings-table-wrapper {
  overflow-x: auto;
}

.table-header {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr 1fr;
  gap: 16px;
  padding: 16px;
  background: var(--bg-hover);
  border-radius: 8px;
  margin-bottom: 8px;
}

.header-cell {
  font-size: 13px;
  font-weight: 700;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.table-body {
  display: flex;
  flex-direction: column;
}

.table-row {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr 1fr;
  gap: 16px;
  padding: 16px;
  border-bottom: 1px solid var(--border-color);
  transition: background 0.2s ease;
}

.table-row:hover {
  background: var(--bg-hover);
}

.table-row:last-child {
  border-bottom: none;
}

.stock-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: hidden;
}

.stock-symbol {
  font-weight: 700;
  color: var(--text-primary);
  font-size: 15px;
}

.stock-name {
  font-size: 13px;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.quantity-cell,
.value-cell {
  display: flex;
  align-items: center;
  font-weight: 600;
  color: var(--text-primary);
}

.profit-cell {
  display: flex;
  align-items: center;
}

.pl-badge {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 700;
  background: var(--profit-bg);
  color: var(--profit-color);
  min-width: 80px;
  text-align: center;
}

.profit-cell.negative .pl-badge {
  background: var(--loss-bg);
  color: var(--loss-color);
}

.empty-state-text, .empty-state-table {
  color: var(--text-secondary);
  font-style: italic;
  text-align: center;
  padding: 24px;
}

/* Responsive Adjustments */
@media (max-width: 1024px) {
  .dashboard-container {
    padding: 20px;
  }
  
  .holdings-container {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .dashboard-container {
    padding: 16px;
  }
  
  .dashboard-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
  }
  
  .header-actions {
    width: 100%;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 16px;
  }
  
  .btn-create-portfolio {
    flex: 1;
    min-width: 200px;
    justify-content: center;
  }
  
  .user-info {
    padding-left: 0;
    border-left: none;
    border-top: 1px solid var(--border-color);
    padding-top: 16px;
    width: 100%;
    justify-content: space-between;
  }
  
  .overview-cards {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .card-value {
    font-size: 32px;
  }
  
  .premium-card, .overview-card {
    padding: 20px;
  }
  
  .table-header, .table-row {
    min-width: 700px; /* Force scroll on small screens */
  }
  
  .pie-chart-wrapper {
    flex-direction: column;
  }
}

@media (max-width: 480px) {
  .dashboard-container {
    padding: 12px;
  }
  
  .card-value {
    font-size: 28px;
  }
  
  .premium-card, .overview-card {
    padding: 16px;
  }
  
  .btn-create-portfolio {
    padding: 10px 20px;
    font-size: 13px;
  }
  
  .user-avatar {
    width: 36px;
    height: 36px;
    font-size: 14px;
  }
  
  .user-name {
    font-size: 14px;
  }
}
</style>