<template>
  <div class="record-page" :class="{ 'dark-theme': $q.dark.isActive }">
    <div class="page-header">
      <h1 class="page-title">
        {{ languageStore.isThai ? 'บันทึกการซื้อหุ้น' : 'Stock Purchase Records' }}
      </h1>
      
      <div class="header-actions">
        <q-select
          v-model="selectedPortfolioId"
          :options="portfolioStore.portfolios"
          option-label="name"
          option-value="id"
          emit-value
          map-options
          outlined
          dense
          :dark="$q.dark.isActive"
          class="portfolio-selector"
          :label="languageStore.isThai ? 'เลือกพอร์ตฟอลิโอ' : 'Select Portfolio'"
        />

        <q-btn
          color="primary"
          icon="add"
          :label="languageStore.isThai ? 'บันทึกรายการ' : 'New Purchase'"
          @click="openForm()"
          class="btn-create shadow-2"
          no-caps
        />

        <q-btn color="info" icon="create_new_folder" :label="languageStore.isThai ? 'สร้างโฟลเดอร์' : 'New Folder'" @click="createNewFolder" class="btn-folder shadow-2" no-caps />

        <q-btn color="secondary" icon="download" @click="exportTable" class="btn-export shadow-2" round>
          <q-tooltip>{{ languageStore.isThai ? 'ส่งออก Excel' : 'Export CSV' }}</q-tooltip>
        </q-btn>
        
        <q-btn
          color="grey-7"
          icon="refresh"
          :label="languageStore.isThai ? 'รีเฟรช' : 'Refresh'"
          @click="refreshData"
          class="btn-refresh"
          no-caps
          :loading="loading"
        />
      </div>
    </div>

    <div class="table-container premium-card">
      <div class="table-header-section responsive-table-container">
        <h3 class="section-title">
          {{ languageStore.isThai ? 'รายการสินทรัพย์' : 'Current Holdings' }}
        </h3>
        <q-tabs 
          v-model="recordTab" 
          dense 
          :dark="$q.dark.isActive"
          class="text-grey" 
          active-color="primary" 
          indicator-color="primary" 
          align="right" 
          narrow-indicator
        >
          <q-tab name="open" :label="languageStore.isThai ? 'ถือครองอยู่ (Open)' : 'Open Positions'" />
          <q-tab name="closed" :label="languageStore.isThai ? 'ประวัติการขาย (History)' : 'Trade History'" />
        </q-tabs>
      </div>
      
      <q-tab-panels v-model="recordTab" animated style="background: transparent;">
  <q-tab-panel name="open" class="q-pa-none">
    <!-- Folder-based Holdings View -->
    <div class="folder-container">
      <q-expansion-item
        v-for="folder in groupedPurchases"
        :key="folder.folderName"
        :dark="$q.dark.isActive"
        class="folder-expansion"
        :label="folder.folderName"
        :header-class="'folder-header'"
        :content-class="'folder-content'"
        expand-separator
        icon="folder"
      >
        <template #header>
          <div class="folder-header-content row items-center full-width">
            <div class="col-auto">
              <q-icon name="folder" size="24px" class="folder-icon" />
            </div>
            <div class="col">
              <div class="folder-name">{{ folder.folderName }}</div>
              <div class="folder-summary">
                <span class="summary-item">
                  {{ folder.totalStocks }} {{ languageStore.isThai ? 'หุ้น' : 'stocks' }}
                </span>
                <span class="summary-separator">·</span>
                <span class="summary-item value">
                  ${{ folder.totalValue.toFixed(2) }}
                </span>
                <span class="summary-separator">·</span>
                <span 
                  class="summary-item pl"
                  :class="folder.totalPL >= 0 ? 'positive' : 'negative'"
                >
                  {{ folder.totalPL >= 0 ? '+' : '' }}${{ Math.abs(folder.totalPL).toFixed(2) }}
                </span>
              </div>
            </div>
            <div class="col-auto">
              <q-icon name="expand_more" class="expand-icon" />
            </div>
          </div>
        </template>

        <q-card flat class="folder-table-card">
          <div class="responsive-table-container">
          <q-table
            :dark="$q.dark.isActive"
            :rows="folder.purchases"
            :columns="[
              { name: 'symbol', label: 'Symbol', field: 'symbol', align: 'left', sortable: true },
              { name: 'name', label: 'Name', field: 'name', align: 'left', sortable: true },
              { name: 'shares', label: 'Shares', field: 'shares', align: 'right', sortable: true },
              { name: 'avgCost', label: 'Avg Cost', field: 'avg_cost', align: 'right', sortable: true, format: (val) => `$${Number(val).toFixed(2)}` },
              { name: 'currentPrice', label: 'Current Price', field: 'current_price', align: 'right', sortable: true, format: (val) => `$${val.toFixed(2)}` },
              { name: 'value', label: 'Value', field: 'value', align: 'right', sortable: true, format: (val) => `$${val.toFixed(2)}` },
              { name: 'pl', label: 'P/L', field: 'pl', align: 'right', sortable: true },
              { name: 'plPercent', label: 'P/L %', field: 'pl_percent', align: 'right', sortable: true },
              { name: 'actions', label: 'Actions', field: 'actions', align: 'center' }
            ]"
            row-key="id"
            :loading="loading"
            flat
            class="folder-table"
            table-header-class="bg-transparent"
          >
            <template #body-cell-symbol="props">
              <q-td :props="props">
                <span class="text-weight-bold">{{ props.value }}</span>
              </q-td>
            </template>

            <template #body-cell-pl="props">
              <q-td :props="props">
                <div class="pl-badge" :class="props.value >= 0 ? 'positive' : 'negative'">
                  {{ props.value >= 0 ? '+' : '-' }}${{ Math.abs(props.value).toFixed(2) }}
                </div>
              </q-td>
            </template>
            
            <template #body-cell-plPercent="props">
              <q-td :props="props">
                <div class="pl-badge" :class="props.value >= 0 ? 'positive' : 'negative'">
                  {{ props.value >= 0 ? '+' : '-' }}{{ Math.abs(props.value).toFixed(2) }}%
                </div>
              </q-td>
            </template>
            
            <template #body-cell-actions="props">
              <q-td :props="props">
                <q-btn flat round dense icon="edit" color="primary" @click="openForm(props.row)">
                  <q-tooltip>{{ languageStore.isThai ? 'แก้ไข' : 'Edit' }}</q-tooltip>
                </q-btn>
                <q-btn flat round dense icon="attach_money" color="positive" @click="sellPurchase(props.row)">
                  <q-tooltip>{{ languageStore.isThai ? 'ขายหุ้น' : 'Sell' }}</q-tooltip>
                </q-btn>
                <q-btn flat round dense icon="delete" color="negative" @click="deletePurchase(props.row)">
                  <q-tooltip>{{ languageStore.isThai ? 'ลบ (ข้อผิดพลาด)' : 'Delete (Mistake)' }}</q-tooltip>
                </q-btn>
              </q-td>
            </template>
          </q-table>
          </div>
        </q-card>
      </q-expansion-item>
    </div>
  </q-tab-panel>

  <q-tab-panel name="closed" class="q-pa-none">
    <div class="responsive-table-container">
      <q-table
        :dark="$q.dark.isActive"
        :rows="closedTrades"
        :columns="[
          { name: 'symbol', label: 'Symbol', field: 'stock_symbol', align: 'left', sortable: true },
          { name: 'name', label: 'Name', field: 'stock_name', align: 'left' },
          { name: 'shares', label: 'Shares', field: 'shares_count', align: 'right' },
          { name: 'buyPrice', label: 'Buy Price', field: 'purchase_price', align: 'right', format: (val) => `$${Number(val).toFixed(2)}` },
          { name: 'soldPrice', label: 'Sold Price', field: 'sold_price', align: 'right', format: (val) => `$${Number(val).toFixed(2)}` },
          { name: 'realizedPL', label: 'Realized P/L', field: 'id', align: 'right' },
          { name: 'date', label: 'Sold Date', field: 'sold_date', align: 'right', format: (val) => new Date(val).toLocaleDateString() }
        ]"
        row-key="id"
        :loading="loading"
        flat
        class="folder-table premium-card q-mt-md"
        table-header-class="bg-transparent"
      >
        <template #body-cell-symbol="props">
          <q-td :props="props">
            <span class="text-weight-bold text-primary">{{ props.row.stock_symbol }}</span>
          </q-td>
        </template>
        <template #body-cell-realizedPL="props">
          <q-td :props="props">
            <span 
              class="pl-badge" 
              :class="(props.row.sold_price - props.row.purchase_price) * props.row.shares_count >= 0 ? 'positive' : 'negative'"
            >
              {{ (props.row.sold_price - props.row.purchase_price) * props.row.shares_count >= 0 ? '+' : '' }}${{ ((props.row.sold_price - props.row.purchase_price) * props.row.shares_count).toFixed(2) }}
            </span>
          </q-td>
        </template>
      </q-table>
      <div v-if="closedTrades.length === 0 && !loading" class="empty-state-text text-center q-pa-xl text-grey">
         <q-icon name="history" size="48px" class="q-mb-md opacity-50" />
         <div class="text-h6">{{ languageStore.isThai ? 'ยังไม่มีประวัติการขาย' : 'No trade history yet.' }}</div>
      </div>
    </div>
  </q-tab-panel>
</q-tab-panels>
    </div>

    <q-dialog v-model="showForm" persistent backdrop-filter="blur(4px)">
      <q-card class="premium-dialog" style="min-width: 600px; max-width: 90vw; background-color: var(--bg-card, #1e293b); color: var(--text-primary, #f8fafc);">
        <q-card-section class="dialog-header row items-center">
          <div class="text-h6 text-weight-bold">
            {{ editingPurchase 
              ? (languageStore.isThai ? 'แก้ไขรายการ' : 'Edit Purchase')
              : (languageStore.isThai ? 'บันทึกรายการใหม่' : 'Record New Purchase')
            }}
          </div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-pt-md">
          <div class="row q-col-gutter-md">
            <div class="col-12 col-md-6">
              <q-select
                v-model="selectedStock"
                :options="stockOptions"
                option-label="name"
                :dark="$q.dark.isActive"
                option-value="symbol"
                emit-value
                map-options
                :label="languageStore.isThai ? 'เลือกหุ้น' : 'Select Stock'"
                outlined
                dense
                use-input
                fill-input
                hide-selected
                input-debounce="0"
                :loading="stockLoading"
                :disable="stockLoading"
                @filter="filterStocks"
                @update:model-value="onStockSelect"
                :error="!!formErrors.stock_symbol"
                :error-message="formErrors.stock_symbol"
              >
                <template v-slot:no-option>
                  <q-item>
                    <q-item-section class="text-grey">
                      {{ languageStore.isThai ? 'ไม่พบข้อมูล' : 'No results' }}
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </div>

            <div class="col-12 col-md-6">
              <q-input
                v-model.number="form.calculated_shares"
                type="number"
                :dark="$q.dark.isActive"
                :label="languageStore.isThai ? 'จำนวนหุ้นที่ได้' : 'Calculated Shares'"
                outlined
                dense
                readonly
                class="readonly-input"
                hint="Auto-calculated from amount and price"
              />
            </div>

            <div class="col-12 col-md-6">
              <q-input
                v-model.number="form.purchase_price"
                type="number"
                :dark="$q.dark.isActive"
                :label="languageStore.isThai ? 'ราคาต่อหุ้น' : 'Price per Share'"
                outlined
                dense
                @update:model-value="calculateTotal"
                :error="!!formErrors.purchase_price"
                :error-message="formErrors.purchase_price"
              />
            </div>

            <div class="col-12 col-md-6">
              <q-input
                v-model.number="form.total_amount"
                type="number"
                :dark="$q.dark.isActive"
                :label="languageStore.isThai ? 'จำนวนเงินลงทุน' : 'Investment Amount'"
                outlined
                dense
                @update:model-value="calculateTotal"
                :error="!!formErrors.total_amount"
                :error-message="formErrors.total_amount"
              />
            </div>

            <div class="col-12 col-md-6">
              <q-select
                v-model="form.currency"
                :options="currencies"
                option-label="label"
                :dark="$q.dark.isActive"
                option-value="value"
                :label="languageStore.isThai ? 'สกุลเงิน' : 'Currency'"
                outlined
                dense
              />
            </div>

            <div class="col-12 col-md-6">
              <q-select
                v-model="form.folder_name"
                :options="filteredFolders"
                use-input
                :dark="$q.dark.isActive"
                new-value-mode="add-unique"
                :label="languageStore.isThai ? 'Folder / Category' : 'Folder / Category'"
                outlined
                dense
                clearable
                :hint="languageStore.isThai ? 'Select existing folder or type new one' : 'Select existing folder or type new one'"
                @filter="filterFolders"
              />
            </div>

            <div class="col-12 col-md-6">
              <q-input
                v-model="form.purchase_date"
                type="date"
                :dark="$q.dark.isActive"
                :label="languageStore.isThai ? 'วันที่ซื้อ' : 'Purchase Date'"
                outlined
                dense
                :error="!!formErrors.purchase_date"
                :error-message="formErrors.purchase_date"
              />
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md border-top">
          <q-btn flat :label="languageStore.isThai ? 'ยกเลิก' : 'Cancel'" v-close-popup class="q-px-md" />
          <q-btn
            color="primary"
            :label="editingPurchase ? (languageStore.isThai ? 'อัปเดต' : 'Update') : (languageStore.isThai ? 'บันทึก' : 'Save')"
            :loading="loading"
            :disable="loading"
            @click="submitForm"
            class="q-px-lg shadow-2"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useQuasar, exportFile } from 'quasar';
import { usePortfolioStore } from 'stores/PortfolioStore';
import { useLanguageStore } from 'stores/LanguageStore';
import { fetchLivePricesWithCache, calculateProfitLoss } from 'src/utils/marketData';
import { api } from 'boot/axios';

interface StockPurchase {
  id: number;
  symbol: string;
  name: string;
  shares: number;
  avg_cost: number;
  current_price: number;
  value: number;
  pl: number;
  pl_percent: number;
  is_profit: boolean;
  folder_name?: string;
}

interface ClosedTrade {
  id: number;
  stock_symbol: string;
  stock_name: string;
  shares_count: number;
  purchase_price: number;
  sold_price: number;
  sold_date: string;
  portfolio_id: number;
}

interface ApiError {
  message?: string;
  response?: {
    status?: number;
    data?: {
      message?: string;
    };
  };
}

interface StockPurchaseForm {
  stock_symbol: string;
  stock_name: string;
  purchase_price: number | null;
  total_amount: number | null;
  calculated_shares: number | null;
  currency: string;
  purchase_date: string;
  folder_name: string;
}

const $q = useQuasar();
const portfolioStore = usePortfolioStore();
const languageStore = useLanguageStore();

// State
// 🔧 เปลี่ยนตัวแปรมาเก็บ ID แบบเดียวกับหน้า Assets
const selectedPortfolioId = ref<number | null>(null);
const loading = ref(false);
const stockLoading = ref(false);
const purchases = ref<StockPurchase[]>([]);
const showForm = ref(false);
const editingPurchase = ref<StockPurchase | null>(null);
const customFolders = ref<string[]>([]);
const recordTab = ref('open');
const closedTrades = ref<ClosedTrade[]>([]);

// Form state
const form = ref<StockPurchaseForm>({
  stock_symbol: '',
  stock_name: '',
  purchase_price: null as number | null,
  total_amount: null as number | null,
  calculated_shares: null as number | null,
  currency: 'USD',
  purchase_date: new Date().toISOString().split('T')[0] as string,
  folder_name: '',
});

// Form validation state
const formErrors = ref<Record<string, string>>({});

// Currency options
const currencies = [
  { label: 'USD', value: 'USD' },
  { label: 'GBP', value: 'GBP' },
  { label: 'EUR', value: 'EUR' },
  { label: 'JPY', value: 'JPY' },
  { label: 'AUD', value: 'AUD' },
  { label: 'CAD', value: 'CAD' },
  { label: 'CHF', value: 'CHF' },
  { label: 'CNY', value: 'CNY' },
  { label: 'HKD', value: 'HKD' },
  { label: 'INR', value: 'INR' },
  { label: 'MXN', value: 'MXN' },
  { label: 'NZD', value: 'NZD' },
  { label: 'RUB', value: 'RUB' },
  { label: 'SGD', value: 'SGD' },
  { label: 'ZAR', value: 'ZAR' },
  { label: 'TRY', value: 'TRY' },
  { label: 'SEK', value: 'SEK' },
  { label: 'NOK', value: 'NOK' },
  { label: 'DKK', value: 'DKK' },
];

// Folder options computed from existing purchases
const folderOptions = computed(() => {
  const uniqueFolders = new Set<string>([...customFolders.value]);
  purchases.value.forEach(purchase => {
    if (purchase.folder_name) {
      uniqueFolders.add(purchase.folder_name);
    }
  });
  return Array.from(uniqueFolders).sort();
});

// Group purchases by folder
const groupedPurchases = computed(() => {
  const groups = new Map<string, StockPurchase[]>();
  
  purchases.value.forEach(purchase => {
    const folderName = purchase.folder_name || (languageStore.isThai ? 'ไม่ได้จัดหมวดหมู่' : 'Uncategorized');
    if (!groups.has(folderName)) {
      groups.set(folderName, []);
    }
    groups.get(folderName)!.push(purchase);
  });
  
  // Ensure custom empty folders are rendered
  customFolders.value.forEach(folder => {
    if (!groups.has(folder)) {
      groups.set(folder, []);
    }
  });
  
  // Convert to array and calculate folder summaries
  return Array.from(groups.entries()).map(([folderName, purchases]) => {
    const totalStocks = purchases.length;
    const totalPL = purchases.reduce((sum, p) => sum + p.pl, 0);
    const totalValue = purchases.reduce((sum, p) => sum + p.value, 0);
    
    return {
      folderName,
      purchases,
      totalStocks,
      totalPL,
      totalValue
    };
  }).sort((a, b) => {
    // Sort "Uncategorized" last, then alphabetically
    const uncategorized = languageStore.isThai ? 'ไม่ได้จัดหมวดหมู่' : 'Uncategorized';
    if (a.folderName === uncategorized) return 1;
    if (b.folderName === uncategorized) return -1;
    return a.folderName.localeCompare(b.folderName);
  });
});

const selectedStock = ref<{ symbol: string; name: string } | string | null>(null);
const stockOptions = ref<{ symbol: string; name: string }[]>([]);
const filteredFolders = ref<string[]>([]);

// Filter function for folders
const filterFolders = (val: string, update: (callback: () => void) => void) => {
  update(() => {
    const needle = val.toLowerCase();
    filteredFolders.value = folderOptions.value.filter(v => v.toLowerCase().indexOf(needle) > -1);
  });
};

interface Stock {
  symbol: string;
  name: string;
}

// Load stock data from API
const loadStockData = async () => {
  stockLoading.value = true;
  try {
    // 🔧 เรียก API จริงหลังจากการสร้าง stocks endpoint
    const response = await api.get('/stocks');
    stockOptions.value = response.data.map((stock: Stock) => ({
      symbol: stock.symbol,
      name: stock.name
    }));
  } catch (error) {
    console.error('Failed to load stock data:', error);
    // Fallback to mock data if API fails
    stockOptions.value = stockData;
  } finally {
    stockLoading.value = false;
  }
};

// Stock data with symbol and company name (fallback)
const stockData = [
  { symbol: 'AAPL', name: 'Apple Inc.' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.' },
  { symbol: 'MSFT', name: 'Microsoft Corporation' },
  { symbol: 'TSLA', name: 'Tesla, Inc.' },
  { symbol: 'AMZN', name: 'Amazon.com, Inc.' },
  { symbol: 'META', name: 'Meta Platforms, Inc.' },
  { symbol: 'NVDA', name: 'NVIDIA Corporation' },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.' },
  { symbol: 'V', name: 'Visa Inc.' },
  { symbol: 'JNJ', name: 'Johnson & Johnson' },
];

const filterStocks = (val: string, update: (callback: () => void) => void) => {
  if (val === '') {
    update(() => {
      stockOptions.value = stockData;
    });
    return;
  }

  update(() => {
    const needle = val.toLowerCase();
    stockOptions.value = stockData.filter(stock => 
      stock.symbol.toLowerCase().includes(needle) || 
      stock.name.toLowerCase().includes(needle)
    );
  });
};

const onStockSelect = (stockSymbol: string | { symbol: string; name: string } | null) => {
  if (stockSymbol) {
    // ถ้าเป็น string (emit-value) ให้หา stock จาก stockOptions
    if (typeof stockSymbol === 'string') {
      const stock = stockOptions.value.find(s => s.symbol === stockSymbol);
      if (stock) {
        form.value.stock_symbol = stock.symbol;
        form.value.stock_name = stock.name;
        selectedStock.value = stock; // เก็บ object ไว้แสดงใน select
      }
    } else {
      // ถ้าเป็น object
      form.value.stock_symbol = stockSymbol.symbol;
      form.value.stock_name = stockSymbol.name;
      selectedStock.value = stockSymbol;
    }
  } else {
    form.value.stock_symbol = '';
    form.value.stock_name = '';
    selectedStock.value = null;
  }
};

// Methods
const loadPurchases = async () => {
  if (!selectedPortfolioId.value) return;
  
  loading.value = true;
  purchases.value = []; 
  
  try {
    const response = await api.get(`/stock-purchases/overview/portfolio/${selectedPortfolioId.value}`);
    
    if (response.data && response.data.stocks) {
      const stocks = response.data.stocks.map((stock: StockPurchase & { shares: string | number }) => ({
        ...stock,
        folder_name: stock.folder_name || '', // Explicitly map this
        shares: Number(stock.shares) || 0,
        avg_cost: Number(stock.avg_cost) || 0,
        current_price: Number(stock.current_price) || 0,
        value: Number(stock.value) || 0,
        pl: Number(stock.pl) || 0,
        pl_percent: Number(stock.pl_percent) || 0
      }));
      
      // Fetch real-time prices for all stocks
      const symbols = stocks.map((s: StockPurchase) => s.symbol);
      if (symbols.length > 0) {
        const prices = await fetchLivePricesWithCache(symbols);
        
        // Update stocks with real-time prices
        stocks.forEach((stock: StockPurchase) => {
          const price = prices.get(stock.symbol);
          if (price) {
            const metrics = calculateProfitLoss(stock.shares, stock.avg_cost, price);
            stock.current_price = price;
            stock.value = metrics.value;
            stock.pl = metrics.totalPL;
            stock.pl_percent = metrics.plPercent;
            stock.is_profit = metrics.isProfit;
          }
        });
      }
      
      purchases.value = stocks;
    }
  } catch (error) {
    console.error('Load purchases error:', error);
    $q.notify({
      type: 'negative',
      message: languageStore.isThai ? 'โหลดข้อมูลการซื้อหุ้นล้มเหลว' : 'Failed to load purchases',
      position: 'top'
    });
  } finally {
    loading.value = false;
  }
};

// 🔧 ใช้ Watch ดักการเปลี่ยนแปลงค่าพอร์ต แล้วโหลดข้อมูลใหม่
watch(selectedPortfolioId, (newId) => {
  if (newId) {
    void loadPurchases();
  }
});

const openForm = (purchase: StockPurchase | null = null) => {
  if (purchase) {
    editingPurchase.value = purchase;
    selectedStock.value = { symbol: purchase.symbol, name: purchase.name }; // แสดงชื่อหุ้นในช่อง select ให้ถูกต้อง
    form.value = {
      stock_symbol: purchase.symbol,
      stock_name: purchase.name,
      purchase_price: purchase.avg_cost,
      total_amount: purchase.value,
      calculated_shares: purchase.shares,
      currency: 'USD',
      purchase_date: new Date().toISOString().split('T')[0] as string,
      folder_name: purchase.folder_name || '',
    };
  } else {
    editingPurchase.value = null;
    selectedStock.value = null;
    form.value = {
      stock_symbol: '',
      stock_name: '',
      purchase_price: null,
      total_amount: null,
      calculated_shares: null,
      currency: 'USD',
      purchase_date: new Date().toISOString().split('T')[0] as string,
      folder_name: '',
    };
  }
  showForm.value = true;
};

const calculateTotal = () => {
  if (form.value.total_amount && form.value.purchase_price) {
    form.value.calculated_shares = Math.floor(Number(form.value.total_amount) / Number(form.value.purchase_price));
  }
};

const loadClosedTrades = async () => {
  if (!selectedPortfolioId.value) return;
  try {
    const res = await api.get(`/stock-purchases/history/closed/${selectedPortfolioId.value}`);
    closedTrades.value = res.data;
  } catch (e) {
    console.error('Failed to load closed trades:', e);
  }
};

const sellPurchase = (purchase: StockPurchase) => {
  $q.dialog({
    title: languageStore.isThai ? 'ขายหุ้น' : 'Sell Position',
    message: languageStore.isThai 
      ? `ระบุราคาที่ขายได้ต่อหุ้นสำหรับ ${purchase.symbol} (Price per share)` 
      : `Enter the price per share you sold ${purchase.symbol} at:`,
    prompt: { model: '', type: 'number' },
    cancel: true,
    persistent: true,
    dark: $q.dark.isActive
  }).onOk((data) => {
    void (async () => {
      const soldPrice = Number(data);
      if (soldPrice > 0) {
        loading.value = true;
        try {
          await api.post(`/stock-purchases/${purchase.id}/sell`, { soldPrice });
          $q.notify({ type: 'positive', message: languageStore.isThai ? 'ขายหุ้นสำเร็จ' : 'Sold successfully', position: 'top' });
          await refreshData();
        } catch (error: unknown) {
          const apiError = error as ApiError;
          $q.notify({ 
            type: 'negative', 
            message: apiError.response?.data?.message || 'Failed to sell position',
            position: 'top'
          });
        } finally {
          loading.value = false;
        }
      }
    })();
  });
};

// Form validation
const validateForm = () => {
  const errors: Record<string, string> = {};
  
  if (!form.value.stock_symbol) {
    errors.stock_symbol = languageStore.isThai ? 'กรุณาเลือกหุ้น' : 'Please select a stock';
  }
  
  if (!form.value.stock_name) {
    errors.stock_name = languageStore.isThai ? 'กรุณากรอกชื่อหุ้น' : 'Please enter stock name';
  }
  
  if (!form.value.purchase_price || form.value.purchase_price <= 0) {
    errors.purchase_price = languageStore.isThai ? 'กรุณากรอกราคาที่มากกว่า 0' : 'Please enter a price greater than 0';
  }
  
  if (!form.value.total_amount || form.value.total_amount <= 0) {
    errors.total_amount = languageStore.isThai ? 'กรุณากรอกจำนวนเงินที่มากกว่า 0' : 'Please enter an amount greater than 0';
  }
  
  if (!form.value.purchase_date) {
    errors.purchase_date = languageStore.isThai ? 'กรุณาเลือกวันที่' : 'Please select a date';
  }
  
  // Financial Validation (Check Initial Balance)
  const activePort = portfolioStore.portfolios.find(p => p.id === selectedPortfolioId.value);
  const initialBalance = activePort?.initial_balance || 0;

  // Calculate total currently invested in this portfolio
  const totalInvested = purchases.value.reduce((sum, p) => sum + (p.shares * p.avg_cost), 0);

  // Calculate available cash
  let availableCash = initialBalance - totalInvested;

  // If editing, refund the old amount before checking
  if (editingPurchase.value) {
    availableCash += (editingPurchase.value.shares * editingPurchase.value.avg_cost);
  }

  const requestedAmount = Number(form.value.total_amount);
  if (requestedAmount > availableCash) {
    errors.total_amount = languageStore.isThai 
      ? `เงินทุนไม่เพียงพอ (คงเหลือ: $${availableCash.toLocaleString(undefined, {minimumFractionDigits: 2})})` 
      : `Insufficient funds (Available: $${availableCash.toLocaleString(undefined, {minimumFractionDigits: 2})})`;
  }
  
  formErrors.value = errors;
  return Object.keys(errors).length === 0;
};

const submitForm = async () => {
  if (!selectedPortfolioId.value) {
    $q.notify({
      type: 'negative',
      message: languageStore.isThai ? 'กรุณาเลือกพอร์ตฟอลิโอ' : 'Please select a portfolio',
      position: 'top'
    });
    return;
  }
  
  if (!validateForm()) {
    $q.notify({
      type: 'negative',
      message: languageStore.isThai ? 'กรุณากรอกข้อมูลให้ครบถ้วน' : 'Please fill in all required fields',
      position: 'top'
    });
    return;
  }
  
  loading.value = true;
  try {
    if (form.value.total_amount && form.value.purchase_price) {
      form.value.calculated_shares = Math.floor(Number(form.value.total_amount) / Number(form.value.purchase_price));
    }
    
    const data = {
      stock_symbol: form.value.stock_symbol,
      stock_name: form.value.stock_name,
      purchase_price: Number(form.value.purchase_price),
      total_amount: Number(form.value.total_amount),
      calculated_shares: Number(form.value.calculated_shares),
      currency: form.value.currency,
      purchase_date: form.value.purchase_date,
      folder_name: form.value.folder_name || null,
      portfolio_id: selectedPortfolioId.value, // 🔧 อ้างอิง ID จาก State ใหม่ให้ถูกต้อง
    };

    if (editingPurchase.value) {
      await api.patch(`/stock-purchases/${editingPurchase.value.id}`, data);
      $q.notify({
        type: 'positive',
        message: languageStore.isThai ? 'อัปเดตรายการสำเร็จ' : 'Purchase updated successfully',
        position: 'top'
      });
    } else {
      await api.post('/stock-purchases', data);
      $q.notify({
        type: 'positive',
        message: languageStore.isThai ? 'บันทึกรายการสำเร็จ' : 'Purchase recorded successfully',
        position: 'top'
      });
    }

    showForm.value = false;
    
    await new Promise(resolve => setTimeout(resolve, 500));
    await loadPurchases();
    await portfolioStore.loadPortfolios();
    
  } catch (error: unknown) {
    const apiError = error as ApiError;
    const errorMessage = apiError.response?.data?.message || 
      (languageStore.isThai ? 'บันทึกรายการล้มเหลว' : 'Failed to save purchase');
    
    $q.notify({
      type: 'negative',
      message: `${languageStore.isThai ? 'เกิดข้อผิดพลาด: ' : 'Error: '}${errorMessage}`,
      position: 'top'
    });
  } finally {
    loading.value = false;
  }
};

const deletePurchase = (purchase: StockPurchase) => {
  $q.dialog({
    title: languageStore.isThai ? 'ยืนยันการลบ' : 'Confirm Delete',
    message: languageStore.isThai 
      ? `คุณต้องการลบรายการ ${purchase.symbol || purchase.id} หรือไม่?`
      : `Are you sure you want to delete ${purchase.symbol || purchase.id}?`,
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void (async () => {
      // Optimistic UI Update: Remove immediately from the local array
      const originalPurchases = [...purchases.value];
      purchases.value = purchases.value.filter(p => p.id !== purchase.id);

      try {
        await api.delete(`/stock-purchases/${purchase.id}`);
        $q.notify({
          type: 'positive',
          message: languageStore.isThai ? 'ลบรายการสำเร็จ' : 'Purchase deleted successfully',
          position: 'top'
        });

        // Re-sync quietly
        void portfolioStore.loadPortfolios();
      } catch {
        // Rollback if API fails
        purchases.value = originalPurchases;
        $q.notify({
          type: 'negative',
          message: languageStore.isThai ? 'ลบรายการล้มเหลว' : 'Failed to delete purchase',
          position: 'top'
        });
      }
    })();
  });
};

const refreshData = async () => {
  if (!selectedPortfolioId.value) return;
  
  loading.value = true;
  try {
    await Promise.all([
      loadPurchases(),
      loadClosedTrades(),
      portfolioStore.loadPortfolios(),
      loadStockData()
    ]);
    
    $q.notify({
      type: 'positive',
      message: languageStore.isThai ? 'รีเฟรชข้อมูลสำเร็จ' : 'Data refreshed successfully',
      position: 'top'
    });
  } catch {
    $q.notify({
      type: 'negative',
      message: languageStore.isThai ? 'รีเฟรชข้อมูลล้มเหลว' : 'Failed to refresh data',
      position: 'top'
    });
  } finally {
    loading.value = false;
  }
};

const exportTable = () => {
  // Flatten grouped purchases for export
  const allRecords = groupedPurchases.value.flatMap(group => group.purchases);
  if (allRecords.length === 0) {
    $q.notify({ type: 'warning', message: languageStore.isThai ? 'ไม่มีข้อมูลให้ดาวน์โหลด' : 'No data to export' });
    return;
  }

  const content = [
    // Header Row
    ['Symbol', 'Name', 'Folder', 'Shares', 'Avg Cost', 'Current Price', 'Value', 'P/L', 'P/L %'].join(','),
    // Data Rows
    ...allRecords.map(row => [
      row.symbol,
      `"${row.name}"`, // Quote to handle commas in names
      `"${row.folder_name || 'Uncategorized'}"`,
      row.shares,
      row.avg_cost,
      row.current_price,
      row.value,
      row.pl,
      row.pl_percent
    ].join(','))
  ].join('\r\n');

  const status = exportFile(
    `trading-journal-export-${new Date().toISOString().split('T')[0]}.csv`,
    "\ufeff" + content, // UTF-8 BOM for Excel compatibility
    'text/csv'
  );

  if (status !== true) {
    $q.notify({
      message: languageStore.isThai ? 'เบราว์เซอร์ของคุณปฏิเสธการดาวน์โหลดไฟล์' : 'Browser denied file download...',
      color: 'negative',
      icon: 'warning'
    });
  } else {
    $q.notify({
      message: languageStore.isThai ? 'ดาวน์โหลดไฟล์สำเร็จ' : 'File downloaded successfully',
      color: 'positive',
      icon: 'check'
    });
  }
};

const createNewFolder = () => {
  $q.dialog({
    title: languageStore.isThai ? 'สร้างโฟลเดอร์ใหม่' : 'Create New Folder',
    message: languageStore.isThai ? 'ระบุชื่อโฟลเดอร์ที่ต้องการจัดหมวดหมู่' : 'Enter folder name',
    prompt: { model: '', type: 'text' },
    cancel: true,
    persistent: true,
    dark: $q.dark.isActive
  }).onOk(data => {
    const folderName = data.trim();
    if (folderName && !customFolders.value.includes(folderName)) {
      customFolders.value.push(folderName);
      $q.notify({ type: 'positive', message: languageStore.isThai ? `สร้างโฟลเดอร์ "${folderName}" แล้ว` : `Folder "${folderName}" created`, position: 'top' });
    }
  });
};

onMounted(() => {
  if (portfolioStore.portfolios.length > 0) {
    const initialPort = portfolioStore.activePortfolio || portfolioStore.portfolios[0];
    selectedPortfolioId.value = initialPort?.id || null;
    void loadStockData(); 
  } else {
    $q.notify({
      type: 'warning',
      message: languageStore.isThai ? 'กรุณาสร้างพอร์ตfolioก่อน' : 'Please create a portfolio first',
      position: 'top'
    });
  }
  
  // Sync local dropdown with global active portfolio
  watch(() => portfolioStore.activePortfolio?.id, (newGlobalId) => {
    if (newGlobalId && newGlobalId !== selectedPortfolioId.value) {
      selectedPortfolioId.value = newGlobalId;
    }
  });

  // Sync global store when local dropdown changes
  watch(selectedPortfolioId, (newId) => {
    if (newId) {
      if (newId !== portfolioStore.activePortfolio?.id) {
        portfolioStore.selectPortfolio(newId); // Update global state
      }
      void loadPurchases();
      void loadClosedTrades();
    }
  }, { immediate: true });
});

</script>

<style scoped>
/* =========================================
   PRO-GRADE CSS VARIABLES (LIGHT/DARK THEME)
   ========================================= */
/* =========================================
   MODERN FIN-TECH CSS VARIABLES (LIGHT/DARK THEME)
   ========================================= */
.record-page {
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
  --input-readonly-bg: #f8fafc;
  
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

.record-page.dark-theme {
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
  --input-readonly-bg: rgba(0, 0, 0, 0.2);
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

.btn-create {
  background: var(--gradient-primary) !important;
  border-radius: var(--border-radius) !important;
  font-weight: 700 !important;
  padding: 12px 24px !important;
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.btn-create::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.6s ease;
}

.btn-create:hover::before {
  left: 100%;
}

.btn-create:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.btn-folder {
  background: var(--gradient-info) !important;
  border-radius: var(--border-radius) !important;
  font-weight: 700 !important;
  padding: 12px 24px !important;
  color: white !important;
  position: relative;
  overflow: hidden;
  transition: var(--transition);
}

.btn-folder::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.6s ease;
}

.btn-folder:hover::before {
  left: 100%;
}

.btn-folder:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.btn-refresh {
  background: var(--bg-card-soft) !important;
  color: var(--text-secondary) !important;
  border-radius: var(--border-radius) !important;
  font-weight: 600 !important;
  padding: 12px 20px !important;
  transition: var(--transition);
  border: 1px solid var(--border-color) !important;
}

.btn-refresh:hover {
  background: var(--bg-hover) !important;
  color: var(--text-primary) !important;
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.btn-export {
  background: var(--secondary-color, #6b7280) !important;
  color: white !important;
  border-radius: var(--border-radius) !important;
  font-weight: 600;
  transition: all 0.3s ease;
  border: 1px solid var(--secondary-color, #6b7280) !important;
}

.btn-export:hover {
  background: var(--secondary-hover, #4b5563) !important;
  color: white !important;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(107, 114, 128, 0.3);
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

/* Folder Expansion Items */
.folder-expansion {
  margin-bottom: 16px;
}

.folder-expansion :deep(.q-expansion-item) {
  background: var(--bg-card-soft);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  margin-bottom: 12px;
  overflow: hidden;
  transition: var(--transition);
}

.folder-expansion :deep(.q-expansion-item:hover) {
  border-color: var(--primary-accent);
  box-shadow: var(--shadow-md);
}

.folder-expansion :deep(.q-expansion-item__header) {
  background: linear-gradient(135deg, var(--bg-card-soft), var(--bg-card));
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.folder-expansion :deep(.q-expansion-item__header::before) {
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

.folder-expansion :deep(.q-expansion-item__header:hover::before) {
  opacity: 1;
}

.folder-expansion :deep(.q-expansion-item__header:hover) {
  background: linear-gradient(135deg, var(--bg-hover), var(--bg-card-soft));
}

.folder-expansion :deep(.q-expansion-item__content) {
  padding: 0;
  background: var(--bg-card);
}

.folder-table-wrapper {
  overflow-x: auto;
  max-width: 100%;
}

.folder-table {
  border-radius: 0 !important;
  border: none !important;
}

.folder-table :deep(.q-table) {
  background: transparent !important;
  border: none !important;
}

.folder-table :deep(.q-table thead th) {
  border: none !important;
}

.folder-table :deep(.q-table tbody td) {
  border: none !important;
}

.folder-table :deep(.q-table thead tr) {
  background: var(--bg-card-soft);
}

.folder-table :deep(.q-table th) {
  font-weight: 700 !important;
  font-size: 12px !important;
  text-transform: uppercase !important;
  letter-spacing: 0.05em !important;
  color: var(--text-secondary) !important;
  padding: 12px 16px !important;
  border-bottom: 2px solid var(--border-color) !important;
}

.folder-table :deep(.q-table td) {
  padding: 12px 16px !important;
  border-bottom: 1px solid var(--border-color) !important;
  font-size: 14px !important;
}

.folder-table :deep(.q-table tbody tr:hover) {
  background: var(--bg-hover) !important;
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

/* Action Buttons */
.folder-table :deep(.q-btn) {
  width: 32px;
  height: 32px;
  border-radius: 8px !important;
  transition: var(--transition);
}

.folder-table :deep(.q-btn:hover) {
  transform: translateY(-1px);
}

.folder-table :deep(.q-btn[flat][color="primary"]:hover) {
  background: rgba(79, 70, 229, 0.1) !important;
  color: var(--primary-accent) !important;
}

.folder-table :deep(.q-btn[flat][color="negative"]:hover) {
  background: rgba(239, 68, 68, 0.1) !important;
  color: var(--loss-color) !important;
}

/* Dialog Styles - Glassmorphism */
.dialog-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-lg);
  backdrop-filter: blur(8px);
  min-width: 500px;
  max-width: 90vw;
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 24px 16px;
  border-bottom: 1px solid var(--border-color);
}

.dialog-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.025em;
  margin: 0;
}

.close-btn {
  color: var(--text-secondary) !important;
  background: var(--bg-card-soft) !important;
  border-radius: 8px !important;
  transition: var(--transition);
}

.close-btn:hover {
  background: var(--bg-hover) !important;
  color: var(--text-primary) !important;
}

.dialog-body {
  padding: 24px;
}

.form-group {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
  letter-spacing: 0.025em;
}

.form-input {
  border-radius: var(--border-radius) !important;
  border: 1px solid var(--border-color) !important;
  transition: var(--transition);
}

.form-input:focus {
  border-color: var(--primary-accent) !important;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1) !important;
}

.form-input[readonly] {
  background: var(--input-readonly-bg) !important;
  color: var(--text-secondary) !important;
}

.calculated-shares {
  background: var(--bg-card-soft);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 12px;
  margin-top: 8px;
}

.calculated-shares-label {
  font-size: 12px;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 600;
  margin-bottom: 4px;
}

.calculated-shares-value {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.025em;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px 24px;
  border-top: 1px solid var(--border-color);
}

.cancel-btn {
  color: var(--text-secondary) !important;
  background: var(--bg-card-soft) !important;
  border-radius: var(--border-radius) !important;
  font-weight: 600 !important;
  transition: var(--transition);
}

.cancel-btn:hover {
  background: var(--bg-hover) !important;
  color: var(--text-primary) !important;
}

.submit-btn {
  background: var(--gradient-primary) !important;
  border-radius: var(--border-radius) !important;
  font-weight: 700 !important;
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.submit-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.6s ease;
}

.submit-btn:hover::before {
  left: 100%;
}

.submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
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
  .header-actions {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .portfolio-selector {
    min-width: auto;
  }
  
  .btn-create,
  .btn-refresh {
    width: 100%;
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .record-page {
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
  
  .btn-create,
  .btn-refresh {
    width: 100%;
    justify-content: center;
  }
  
  .folder-table :deep(.q-table td) {
    padding: 8px 12px !important;
    font-size: 12px !important;
  }
  
  .dialog-card {
    min-width: auto;
    margin: 16px;
  }
  
  .dialog-header,
  .dialog-body,
  .dialog-actions {
    padding-left: 20px;
    padding-right: 20px;
  }
}

@media (max-width: 480px) {
  .record-page {
    padding: 12px;
  }
  
  .page-title {
    font-size: 24px;
  }
  
  .table-container {
    padding: 16px;
  }
  
  .section-title {
    font-size: 16px;
  }
  
  .folder-table :deep(.q-table th),
  .folder-table :deep(.q-table td) {
    padding: 6px 8px !important;
    font-size: 11px !important;
  }
  
  .pl-badge {
    font-size: 10px;
    padding: 2px 6px;
  }
  
  .dialog-header,
  .dialog-body,
  .dialog-actions {
    padding-left: 16px;
    padding-right: 16px;
  }
  
  .dialog-actions {
    flex-direction: column;
  }
  
  .cancel-btn,
  .submit-btn {
    width: 100%;
  }
}

.border-top {
  border-top: 1px solid var(--border-color);
}

.readonly-input :deep(.q-field__control) {
  background-color: var(--input-readonly-bg) !important;
}

/* Responsive Adjustments */
@media (max-width: 768px) {
  .record-page {
    padding: 16px;
  }
  
  .page-header {
    flex-direction: column;
    align-items: stretch;
  }
  
  .header-actions {
    flex-direction: column;
    align-items: stretch;
  }
  
  .portfolio-selector, .btn-create {
    width: 100%;
  }
}

/* Force Quasar Table Text Colors for Dark Mode */
:deep(.q-table tbody td) {
  color: var(--text-primary) !important;
}

:deep(.q-table th) {
  color: var(--text-secondary) !important;
  background-color: rgba(0, 0, 0, 0.2) !important;
}

:deep(.q-table__bottom) {
  color: var(--text-secondary) !important;
  border-top: 1px solid var(--border-color) !important;
}

/* Fix striped/hover row colors */
:deep(.q-table tbody tr:hover) {
  background-color: rgba(255, 255, 255, 0.05) !important;
}

/* =========================================
   FOLDER VIEW STYLES
   ========================================= */
.folder-container {
  margin-top: 16px;
}

.folder-expansion {
  margin-bottom: 12px;
  border-radius: 12px;
  overflow: hidden;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
  transition: all 0.3s ease;
}

.folder-expansion:hover {
  box-shadow: 0 8px 12px -2px rgb(0 0 0 / 0.15);
  transform: translateY(-1px);
}

.folder-header-content {
  padding: 16px 20px;
  background: linear-gradient(135deg, var(--bg-card) 0%, rgba(99, 102, 241, 0.05) 100%);
  border-bottom: 1px solid var(--border-color);
}

.folder-icon {
  color: #6366f1;
  margin-right: 12px;
}

.folder-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.folder-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}

.summary-item {
  font-weight: 500;
}

.summary-item.value {
  color: #6366f1;
  font-weight: 600;
}

.summary-item.pl.positive {
  color: var(--profit-color);
  font-weight: 600;
}

.summary-item.pl.negative {
  color: var(--loss-color);
  font-weight: 600;
}

.summary-separator {
  color: var(--text-secondary);
  opacity: 0.5;
}

.expand-icon {
  color: var(--text-secondary);
  transition: transform 0.3s ease;
}

.folder-expansion.q-expansion-item--expanded .expand-icon {
  transform: rotate(180deg);
}

.folder-table-card {
  background: transparent;
  border: none;
  box-shadow: none;
}

.folder-table {
  border-radius: 0;
  background: transparent;
}

:deep(.folder-table .q-table__container) {
  background: transparent;
}

:deep(.folder-table .q-table thead th) {
  background: rgba(0, 0, 0, 0.1);
  color: var(--text-secondary);
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid var(--border-color);
}

:deep(.folder-table .q-table tbody td) {
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  padding: 12px 16px;
}

:deep(.folder-table .q-table tbody tr:hover) {
  background: rgba(99, 102, 241, 0.05);
}

/* Dark mode specific adjustments */
:global(.body--dark) .folder-header-content {
  background: linear-gradient(135deg, var(--bg-card) 0%, rgba(99, 102, 241, 0.1) 100%);
}

:global(.body--dark) .folder-icon {
  color: #818cf8;
}

/* Mobile responsive adjustments */
@media (max-width: 768px) {
  .folder-header-content {
    padding: 12px 16px;
  }
  
  .folder-name {
    font-size: 14px;
  }
  
  .folder-summary {
    font-size: 12px;
    flex-wrap: wrap;
    gap: 4px;
  }
  
  .summary-separator {
    display: none;
  }
  
  :deep(.folder-table .q-table tbody td) {
    padding: 8px 12px;
    font-size: 12px;
  }
  
  :deep(.folder-table .q-table thead th) {
    font-size: 11px;
    padding: 8px 12px;
  }
}
</style>