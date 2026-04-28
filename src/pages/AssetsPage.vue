<template>
  <div class="assets-page" :class="{ 'dark-theme': $q.dark.isActive }">
    <div class="page-header">
      <h1 class="page-title">
        {{ languageStore.isThai ? 'สินทรัพย์' : 'Assets' }}
      </h1>
      
      <div class="header-actions">
        <q-select
          v-model="selectedPortfolioId"
          :options="portfolioStore.portfolios"
          option-label="name"
          option-value="id"
          emit-value
          map-options
          :label="languageStore.isThai ? 'เลือกพอร์ตฟอลิโอ' : 'Select Portfolio'"
          outlined
          dense
          class="portfolio-selector"
        />
      </div>
    </div>

    <div class="row q-col-gutter-lg q-mb-lg">
      <div class="col-12 col-sm-6 col-md-3">
        <div class="overview-card premium-card">
          <div class="overview-icon value-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
          </div>
          <div class="overview-content">
            <h3>{{ languageStore.isThai ? 'มูลค่ารวม' : 'Total Value' }}</h3>
            <p class="overview-value">${{ totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}</p>
          </div>
        </div>
      </div>
      
      <div class="col-12 col-sm-6 col-md-3">
        <div class="overview-card premium-card">
          <div class="overview-icon pl-icon" :class="totalPL >= 0 ? 'positive' : 'negative'">
            <svg v-if="totalPL >= 0" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"></polyline><polyline points="16 17 22 17 22 11"></polyline></svg>
          </div>
          <div class="overview-content">
            <h3>{{ languageStore.isThai ? 'กำไร/ขาดทุนรวม' : 'Total P/L' }}</h3>
            <p class="overview-value" :class="totalPL >= 0 ? 'text-positive' : 'text-negative'">
              {{ totalPL >= 0 ? '+' : '' }}${{ totalPL.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
            </p>
          </div>
        </div>
      </div>
      
      <div class="col-12 col-sm-6 col-md-3">
        <div class="overview-card premium-card">
          <div class="overview-icon stocks-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>
          </div>
          <div class="overview-content">
            <h3>{{ languageStore.isThai ? 'จำนวนสินทรัพย์' : 'Total Assets' }}</h3>
            <p class="overview-value">{{ totalStocks }}</p>
          </div>
        </div>
      </div>
      
      <div class="col-12 col-sm-6 col-md-3">
        <div class="overview-card premium-card">
          <div class="overview-icon ports-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
          </div>
          <div class="overview-content">
            <h3>{{ languageStore.isThai ? 'พอร์ตฟอลิโอ' : 'Portfolios' }}</h3>
            <p class="overview-value">{{ portfolioStore.portfolios.length }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="table-container premium-card">
      <div class="table-header-section responsive-table-container">
        <h3 class="section-title">
          {{ languageStore.isThai ? 'รายการสินทรัพย์ทั้งหมด' : 'Asset Breakdown' }}
        </h3>
      </div>
      
      <div class="responsive-table-container">
      <q-table
        :dark="$q.dark.isActive"
        :rows="assets"
        :columns="[
          { name: 'symbol', label: 'Symbol', field: 'symbol', align: 'left', sortable: true },
          { name: 'name', label: 'Name', field: 'name', align: 'left', sortable: true },
          { name: 'shares', label: 'Shares', field: 'shares', align: 'right', sortable: true },
          { name: 'avgCost', label: 'Avg Cost', field: 'avg_cost', align: 'right', sortable: true, format: (val) => `$${Number(val).toFixed(2)}` },
          { name: 'currentPrice', label: 'Current Price', field: 'current_price', align: 'right', sortable: true, format: (val) => `$${val.toFixed(2)}` },
          { name: 'value', label: 'Value', field: 'value', align: 'right', sortable: true, format: (val) => `$${val.toFixed(2)}` },
          { name: 'pl', label: 'P/L', field: 'pl', align: 'right', sortable: true },
          { name: 'plPercent', label: 'P/L %', field: 'pl_percent', align: 'right', sortable: true }
        ]"
        row-key="id"
        :loading="loading"
        flat
        class="custom-table"
        table-header-class="bg-transparent"
        :rows-per-page-options="[10, 20, 50, 0]"
      >
        <template #body-cell-symbol="props">
          <q-td :props="props">
            <span class="text-weight-bold">{{ props.value }}</span>
          </q-td>
        </template>

        <template #body-cell-name="props">
          <q-td :props="props">
            <span class="text-secondary-themed">{{ props.value }}</span>
          </q-td>
        </template>

        <template v-slot:body-cell-pl="props">
          <q-td :props="props">
            <div class="pl-badge" :class="props.value >= 0 ? 'positive' : 'negative'">
              {{ props.value >= 0 ? '+' : '' }}${{ props.value.toFixed(2) }}
            </div>
          </q-td>
        </template>
        
        <template v-slot:body-cell-plPercent="props">
          <q-td :props="props">
            <div class="pl-badge" :class="props.value >= 0 ? 'positive' : 'negative'">
              {{ props.value >= 0 ? '+' : '' }}{{ props.value.toFixed(2) }}%
            </div>
          </q-td>
        </template>
      </q-table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, computed, watch } from 'vue';
import { useQuasar } from 'quasar';
import { usePortfolioStore } from 'stores/PortfolioStore';
import { useLanguageStore } from 'stores/LanguageStore';
import { fetchLivePricesWithCache, calculateProfitLoss } from 'src/utils/marketData';
import { api } from 'src/boot/axios';

const $q = useQuasar();
const portfolioStore = usePortfolioStore();
const languageStore = useLanguageStore();

// State 
// 🔧 เปลี่ยนตัวแปรมาเก็บ ID แทน Object เพื่อป้องกันปัญหากับ q-select
const selectedPortfolioId = ref<number | null>(null);
const loading = ref(false);

interface Asset {
  id: string;
  symbol: string;
  name: string;
  shares: number;
  avg_cost: number;
  current_price: number;
  value: number;
  pl: number;
  pl_percent: number;
}

const assets = ref<Asset[]>([]);

// Computed values
const totalValue = computed(() => 
  assets.value.reduce((sum, asset) => sum + asset.value, 0)
);

const totalPL = computed(() => 
  assets.value.reduce((sum, asset) => sum + asset.pl, 0)
);

const totalStocks = computed(() => assets.value.length);

// Methods
const loadAssets = async () => {
  if (!selectedPortfolioId.value) return;
  
  loading.value = true;
  // Load assets from API
  assets.value = []; 
  
  try {
    const response = await api.get(`/stock-purchases/overview/portfolio/${selectedPortfolioId.value}`);
    const assetData = response.data.stocks || [];
    
    // Fetch real-time prices for all assets
    const symbols = assetData.map((asset: Asset) => asset.symbol);
    if (symbols.length > 0) {
      const prices = await fetchLivePricesWithCache(symbols);
      
      // Update assets with real-time prices and recalculate metrics
      assets.value = assetData.map((asset: Asset) => {
        const price = prices.get(asset.symbol);
        const currentPrice = price || asset.current_price;
        
        const metrics = calculateProfitLoss(asset.shares, asset.avg_cost, currentPrice);
        
        return {
          ...asset,
          current_price: currentPrice,
          value: metrics.value,
          pl: metrics.totalPL,
          pl_percent: metrics.plPercent
        };
      });
    } else {
      assets.value = assetData;
    }
  } catch (error) {
    console.error('Failed to load assets:', error);
    $q.notify({
      type: 'negative',
      message: languageStore.isThai ? 'โหลดข้อมูลสินทรอพย์' : 'Failed to load assets',
      position: 'top'
    });
  } finally {
    loading.value = false;
  }
};

// 🔧 ใช้ Watch ดักการเปลี่ยนแปลงค่าพอร์ต แล้วโหลดข้อมูลใหม่
watch(selectedPortfolioId, (newId) => {
  if (newId) {
    void loadAssets();
  }
});

// Lifecycle
onMounted(() => {
  if (portfolioStore.portfolios.length > 0) {
    const initialPort = portfolioStore.activePortfolio || portfolioStore.portfolios[0];
    selectedPortfolioId.value = initialPort?.id || null;
    void loadAssets(); 
  } else {
    $q.notify({
      type: 'warning',
      message: languageStore.isThai ? 'ไม่มีพอร์ต กรุณาสร้างพอร์ตใหม่' : 'No portfolios found. Please create a portfolio first.',
      position: 'top'
    });
  }
});
</script>

<style scoped>
/* =========================================
   MODERN FIN-TECH CSS VARIABLES (LIGHT/DARK THEME)
   ========================================= */
.assets-page {
  --bg-page: #f8fafc;
  --bg-card: #ffffff;
  --bg-card-soft: #f1f5f9;
  --bg-hover: #f8fafc;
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
  
  --icon-val-bg: #e0e7ff;
  --icon-val-color: #4338ca;
  --icon-stock-bg: #fef3c7;
  --icon-stock-color: #d97706;
  --icon-port-bg: #e0f2fe;
  --icon-port-color: #0369a1;
  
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

.assets-page.dark-theme {
  --bg-page: #0f172a;
  --bg-card: #1e293b;
  --bg-card-soft: #334155;
  --bg-hover: #334155;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #334155;
  --profit-bg: rgba(16, 185, 129, 0.15);
  --loss-bg: rgba(239, 68, 68, 0.15);
  
  --icon-val-bg: rgba(67, 56, 202, 0.2);
  --icon-val-color: #818cf8;
  --icon-stock-bg: rgba(217, 119, 6, 0.2);
  --icon-stock-color: #fbbf24;
  --icon-port-bg: rgba(3, 105, 161, 0.2);
  --icon-port-color: #38bdf8;
  
  --shadow-md: 0 4px 15px -3px rgb(0 0 0 / 0.4), 0 2px 6px -2px rgb(0 0 0 / 0.5);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -2px rgb(0 0 0 / 0.4);
  --shadow-hover: 0 20px 25px -5px rgb(0 0 0 / 0.6), 0 8px 10px -6px rgb(0 0 0 / 0.5);
}

/* Force table text to be readable in dark mode */
:deep(.q-table tbody td),
:deep(.q-table th),
:deep(.q-table__bottom) {
  color: var(--text-primary, #f8fafc) !important;
}

/* Additional table styling for better contrast */
:deep(.q-table thead th) {
  color: var(--text-secondary, #94a3b8) !important;
  background-color: var(--bg-card-soft, #334155) !important;
}

/* =========================================
   MODERN FIN-TECH LAYOUT & COMPONENTS
   ========================================= */

/* Page Header */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
  flex-wrap: wrap;
  gap: 24px;
}

.page-title {
  font-size: 32px;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.025em;
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.portfolio-selector {
  min-width: 200px;
  border-radius: var(--border-radius) !important;
  border: 1px solid var(--border-color) !important;
  transition: var(--transition);
}

.portfolio-selector:focus {
  border-color: var(--primary-accent) !important;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1) !important;
}

/* Overview Cards Grid */
.overview-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.overview-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 16px;
}

.overview-card::before {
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

.overview-card:hover::before {
  opacity: 1;
}

.overview-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.overview-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: var(--transition);
}

.overview-card:hover .overview-icon {
  transform: scale(1.1);
}

.value-icon {
  background: var(--icon-val-bg);
  color: var(--icon-val-color);
}

.pl-icon.positive {
  background: var(--profit-bg);
  color: var(--profit-color);
}

.pl-icon.negative {
  background: var(--loss-bg);
  color: var(--loss-color);
}

.stocks-icon {
  background: var(--icon-stock-bg);
  color: var(--icon-stock-color);
}

.ports-icon {
  background: var(--icon-port-bg);
  color: var(--icon-port-color);
}

.overview-content {
  flex: 1;
  min-width: 0;
}

.overview-content h3 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  margin: 0 0 8px 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.overview-value {
  font-size: 24px;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.025em;
  margin: 0;
  line-height: 1.1;
}

.overview-value.text-positive {
  color: var(--profit-color);
  background: linear-gradient(135deg, var(--profit-color), #059669);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.overview-value.text-negative {
  color: var(--loss-color);
  background: linear-gradient(135deg, var(--loss-color), #dc2626);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* P/L Badges - Uniform Style */
.pl-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: 6px !important;
  font-weight: 700 !important;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  transition: var(--transition);
}

.pl-badge.positive {
  background: rgba(16, 185, 129, 0.15) !important;
  color: #10b981 !important;
  border: 1px solid #10b981 !important;
}

.pl-badge.negative {
  background: rgba(239, 68, 68, 0.15) !important;
  color: #ef4444 !important;
  border: 1px solid #ef4444 !important;
}

/* Responsive Table Container */
.responsive-table-container {
  overflow-x: auto;
  max-width: 100vw;
}

/* Table Container & Cards */
.table-container {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.table-container::before {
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

.table-container:hover::before {
  opacity: 1;
}

.table-container:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.table-header-section {
  margin-bottom: 24px;
}

.section-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.025em;
  margin: 0;
}

/* Asset Table */
.assets-table {
  border-radius: 0 !important;
}

.assets-table :deep(.q-table) {
  background: transparent !important;
}

.assets-table :deep(.q-table thead tr) {
  background: var(--bg-card-soft);
}

.assets-table :deep(.q-table th) {
  font-weight: 700 !important;
  font-size: 12px !important;
  text-transform: uppercase !important;
  letter-spacing: 0.05em !important;
  color: var(--text-secondary) !important;
  padding: 12px 16px !important;
  border-bottom: 2px solid var(--border-color) !important;
}

.assets-table :deep(.q-table td) {
  padding: 12px 16px !important;
  border-bottom: 1px solid var(--border-color) !important;
  font-size: 14px !important;
}

.assets-table :deep(.q-table tbody tr:hover) {
  background: var(--bg-hover) !important;
}

.assets-table :deep(.symbol-cell) {
  font-weight: 700 !important;
  color: var(--primary-accent) !important;
}

/* P/L Badges */
.pl-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: 9999px;
  font-weight: 700;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  transition: var(--transition);
}

.pl-badge.positive {
  background: var(--profit-bg) !important;
  color: var(--profit-color) !important;
  border: 1px solid var(--profit-color) !important;
}

.pl-badge.negative {
  background: var(--loss-bg) !important;
  color: var(--loss-color) !important;
  border: 1px solid var(--loss-color) !important;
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

/* Responsive Design */
@media (max-width: 1024px) {
  .overview-cards-grid {
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;
  }
  
  .header-actions {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .portfolio-selector {
    min-width: auto;
  }
}

@media (max-width: 768px) {
  .assets-page {
    padding: 16px;
  }
  
  .page-header {
    flex-direction: column;
    align-items: stretch;
    gap: 20px;
  }
  
  .page-title {
    font-size: 28px;
    text-align: center;
  }
  
  .header-actions {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .portfolio-selector {
    width: 100%;
  }
  
  .overview-cards-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .overview-card {
    padding: 20px;
  }
  
  .overview-value {
    font-size: 20px;
  }
  
  .table-container {
    padding: 20px;
  }
  
  .section-title {
    font-size: 18px;
  }
  
  .assets-table :deep(.q-table th),
  .assets-table :deep(.q-table td) {
    padding: 8px 12px !important;
    font-size: 12px !important;
  }
}

@media (max-width: 480px) {
  .assets-page {
    padding: 12px;
  }
  
  .page-title {
    font-size: 24px;
  }
  
  .overview-card {
    padding: 16px;
  }
  
  .overview-value {
    font-size: 18px;
  }
  
  .table-container {
    padding: 16px;
  }
  
  .section-title {
    font-size: 16px;
  }
  
  .assets-table :deep(.q-table th),
  .assets-table :deep(.q-table td) {
    padding: 6px 8px !important;
    font-size: 11px !important;
  }
  
  .pl-badge {
    font-size: 10px;
    padding: 2px 6px;
  }
}


</style>