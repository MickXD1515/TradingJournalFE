<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useQuasar } from 'quasar';
import { useGoalStore } from 'stores/GoalStore';
import { useJournalStore } from 'stores/JournalStore';
import { usePortfolioStore } from 'stores/PortfolioStore';
import { useLanguageStore } from 'stores/LanguageStore';

const $q = useQuasar();
const store = useGoalStore();
const journalStore = useJournalStore();
const portStore = usePortfolioStore();
const languageStore = useLanguageStore();

// State
const showCreateDialog = ref(false);
const selectedStocks = ref<string[]>([]);
const goalName = ref('');
const targetAmount = ref<number | null>(null);
const selectedSector = ref('');
const loading = ref(false);

// Sectors
const sectors = [
  { label: languageStore.isThai ? 'สายยา' : 'Pharmaceutical', value: 'pharmaceutical' },
  { label: languageStore.isThai ? 'สายผลิตภัณฑ์' : 'Consumer Products', value: 'consumer' },
  { label: languageStore.isThai ? 'สายเทคโนโลยี' : 'Technology', value: 'technology' },
  { label: languageStore.isThai ? 'สายการเงิน' : 'Financial', value: 'financial' },
  { label: languageStore.isThai ? 'สายพลังงาน' : 'Energy', value: 'energy' },
];

// Available stocks from current holdings
const availableStocks = computed(() => {
  const holdings = new Map<string, { symbol: string; name: string }>();
  
  journalStore.trades.forEach(trade => {
    if (trade.trade_type === 'BUY') {
      holdings.set(trade.pair, {
        symbol: trade.pair,
        name: trade.pair // Can be enhanced with stock name
      });
    }
  });
  
  return Array.from(holdings.values()).sort((a, b) => a.symbol.localeCompare(b.symbol));
});

// User goals
const userGoals = computed(() => {
  return store.monthlyPlan.targetProfit > 0 ? [{
    id: 1,
    name: languageStore.isThai ? 'เป้าหมายเดือนปัจจุบัน' : 'Current Month Goal',
    targetAmount: store.monthlyPlan.targetProfit,
    stocks: selectedStocks.value,
    sector: selectedSector.value,
    createdAt: new Date()
  }] : [];
});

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
    void store.loadGoalByMonth(activePort.id, new Date().getFullYear(), new Date().getMonth() + 1);
  }
});

// Methods
const openCreateDialog = () => {
  showCreateDialog.value = true;
  goalName.value = '';
  targetAmount.value = null;
  selectedStocks.value = [];
  selectedSector.value = '';
};

const createGoal = async () => {
  if (!goalName.value || !targetAmount.value || selectedStocks.value.length === 0) {
    $q.notify({
      type: 'negative',
      message: languageStore.isThai ? 'กรุณากรอกข้อมูลให้ครบถ้วน' : 'Please fill all required fields',
      position: 'top'
    });
    return;
  }

  loading.value = true;
  try {
    const activePort = portStore.activePortfolio;
    if (activePort) {
      await store.setTargetPnL(activePort.id, new Date().getFullYear(), new Date().getMonth() + 1, targetAmount.value);
      
      $q.notify({
        type: 'positive',
        message: languageStore.isThai ? 'สร้างเป้าหมายสำเร็จ' : 'Goal created successfully',
        position: 'top'
      });
      
      showCreateDialog.value = false;
    }
  } catch {
    $q.notify({
      type: 'negative',
      message: languageStore.isThai ? 'สร้างเป้าหมายล้มเหลว' : 'Failed to create goal',
      position: 'top'
    });
  } finally {
    loading.value = false;
  }
};

const deleteGoal = () => {
  $q.dialog({
    title: languageStore.isThai ? 'ยืนยันการลบ' : 'Confirm Delete',
    message: languageStore.isThai ? 'คุณต้องการลบเป้าหมายนี้ใช่หรือไม่?' : 'Do you want to delete this goal?',
    cancel: true,
    persistent: true
  }).onOk(() => {
    // Implement delete logic here
    $q.notify({
      type: 'positive',
      message: languageStore.isThai ? 'ลบเป้าหมายสำเร็จ' : 'Goal deleted successfully',
      position: 'top'
    });
  });
};

const toggleStock = (stockSymbol: string) => {
  const index = selectedStocks.value.indexOf(stockSymbol);
  if (index > -1) {
    selectedStocks.value.splice(index, 1);
  } else {
    selectedStocks.value.push(stockSymbol);
  }
};
</script>

<template>
  <div class="goals-container">
    <!-- Header -->
    <div class="goals-header">
      <h1 class="goals-title">
        {{ languageStore.isThai ? 'เป้าหมาย' : 'Goals' }}
      </h1>
      <button 
        @click="openCreateDialog"
        class="create-btn"
      >
        <span class="plus-icon">+</span>
        {{ languageStore.isThai ? 'สร้างเป้าหมายใหม่' : 'Create New Goal' }}
      </button>
    </div>

    <!-- Goals List -->
    <div class="goals-list">
      <div 
        v-for="goal in userGoals" 
        :key="goal.id"
        class="goal-card"
      >
        <div class="goal-header">
          <h3 class="goal-name">{{ goal.name }}</h3>
          <div class="goal-actions">
            <button 
              @click="deleteGoal"
              class="delete-btn"
            >
              {{ languageStore.isThai ? 'ลบ' : 'Delete' }}
            </button>
          </div>
        </div>
        
        <div class="goal-content">
          <div class="goal-target">
            <span class="target-label">
              {{ languageStore.isThai ? 'เป้าหมาย:' : 'Target:' }}
            </span>
            <span class="target-value">${{ goal.targetAmount.toLocaleString() }}</span>
          </div>
          
          <div class="goal-stocks">
            <span class="stocks-label">
              {{ languageStore.isThai ? 'หุ้นที่เลือก:' : 'Selected Stocks:' }}
            </span>
            <div class="stocks-list">
              <span 
                v-for="stock in goal.stocks" 
                :key="stock"
                class="stock-tag"
              >
                {{ stock }}
              </span>
            </div>
          </div>
          
          <div class="goal-sector">
            <span class="sector-label">
              {{ languageStore.isThai ? 'ประเภท:' : 'Sector:' }}
            </span>
            <span class="sector-value">
              {{ sectors.find(s => s.value === goal.sector)?.label || goal.sector }}
            </span>
          </div>
        </div>
      </div>
      
      <!-- Empty State -->
      <div v-if="userGoals.length === 0" class="empty-state">
        <div class="empty-icon">🎯</div>
        <h3>{{ languageStore.isThai ? 'ยังไม่มีเป้าหมาย' : 'No Goals Yet' }}</h3>
        <p>{{ languageStore.isThai ? 'สร้างเป้าหมายแรกของคุณเพื่อเริ่มต้น' : 'Create your first goal to get started' }}</p>
        <button 
          @click="openCreateDialog"
          class="create-btn primary"
        >
          {{ languageStore.isThai ? 'สร้างเป้าหมายแรก' : 'Create First Goal' }}
        </button>
      </div>
    </div>

    <!-- Create Goal Dialog -->
    <div v-if="showCreateDialog" class="dialog-overlay">
      <div class="dialog">
        <div class="dialog-header">
          <h2>{{ languageStore.isThai ? 'สร้างเป้าหมายใหม่' : 'Create New Goal' }}</h2>
          <button 
            @click="showCreateDialog = false"
            class="close-btn"
          >
            ×
          </button>
        </div>
        
        <div class="dialog-content">
          <div class="form-group">
            <label>{{ languageStore.isThai ? 'ชื่อเป้าหมาย' : 'Goal Name' }}</label>
            <input 
              v-model="goalName"
              type="text"
              :placeholder="languageStore.isThai ? 'ตั้งชื่อเป้าหมายของคุณ' : 'Name your goal'"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <label>{{ languageStore.isThai ? 'เลือกหุ้นที่ถืออยู่' : 'Select from Current Holdings' }}</label>
            <div class="stocks-selector">
              <div 
                v-for="stock in availableStocks" 
                :key="stock.symbol"
                class="stock-option"
                :class="{ 'selected': selectedStocks.includes(stock.symbol) }"
                @click="toggleStock(stock.symbol)"
              >
                <div class="stock-info">
                  <span class="stock-symbol">{{ stock.symbol }}</span>
                  <span class="stock-name">{{ stock.name }}</span>
                </div>
                <div class="stock-checkbox">
                  <span v-if="selectedStocks.includes(stock.symbol)">✓</span>
                </div>
              </div>
            </div>
          </div>
          
          <div class="form-group">
            <label>{{ languageStore.isThai ? 'ประเภทหุ้น' : 'Stock Sector' }}</label>
            <select 
              v-model="selectedSector"
              class="form-select"
            >
              <option value="">{{ languageStore.isThai ? 'เลือกประเภท' : 'Select sector' }}</option>
              <option 
                v-for="sector in sectors" 
                :key="sector.value"
                :value="sector.value"
              >
                {{ sector.label }}
              </option>
            </select>
          </div>
          
          <div class="form-group">
            <label>{{ languageStore.isThai ? 'เป้าหมาย (บาท)' : 'Target Amount (USD)' }}</label>
            <input 
              v-model.number="targetAmount"
              type="number"
              :placeholder="languageStore.isThai ? 'ระบุจำนวนเงินเป้าหมาย' : 'Enter target amount'"
              class="form-input"
            />
          </div>
        </div>
        
        <div class="dialog-actions">
          <button 
            @click="showCreateDialog = false"
            class="cancel-btn"
          >
            {{ languageStore.isThai ? 'ยกเลิก' : 'Cancel' }}
          </button>
          <button 
            @click="createGoal"
            :disabled="loading"
            class="submit-btn"
          >
            {{ loading ? (languageStore.isThai ? 'กำลังสร้าง...' : 'Creating...') : (languageStore.isThai ? 'สร้างเป้าหมาย' : 'Create Goal') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.goals-container {
  padding: 24px;
  max-width: 800px;
  margin: 0 auto;
}

.goals-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.goals-title {
  font-size: 32px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
}

.create-btn {
  padding: 12px 24px;
  background: #4CAF50;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.create-btn:hover {
  background: #45a049;
}

.create-btn.primary {
  background: #2196F3;
}

.create-btn.primary:hover {
  background: #1976D2;
}

.plus-icon {
  font-size: 18px;
  font-weight: bold;
}

.goals-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.goal-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.goal-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.goal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.goal-name {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
}

.goal-actions {
  display: flex;
  gap: 8px;
}

.delete-btn {
  padding: 6px 12px;
  background: #f44336;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.delete-btn:hover {
  background: #d32f2f;
}

.goal-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.goal-target,
.goal-stocks,
.goal-sector {
  display: flex;
  align-items: center;
  gap: 8px;
}

.target-label,
.stocks-label,
.sector-label {
  font-size: 14px;
  color: #666;
  min-width: 80px;
}

.target-value,
.sector-value {
  font-size: 14px;
  font-weight: 600;
  color: #1a1a1a;
}

.stocks-list {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.stock-tag {
  padding: 4px 8px;
  background: #e3f2fd;
  color: #1976d2;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.empty-state {
  text-align: center;
  padding: 48px 24px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-state h3 {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0 0 8px 0;
}

.empty-state p {
  font-size: 14px;
  color: #666;
  margin: 0 0 24px 0;
}

.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.dialog {
  background: white;
  border-radius: 12px;
  padding: 24px;
  max-width: 500px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.dialog-header h2 {
  font-size: 20px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  color: #666;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  color: #1a1a1a;
}

.dialog-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 14px;
  font-weight: 500;
  color: #1a1a1a;
}

.form-input,
.form-select {
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s ease;
}

.form-input:focus,
.form-select:focus {
  outline: none;
  border-color: #4CAF50;
}

.stocks-selector {
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
}

.stock-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  cursor: pointer;
  transition: background 0.2s ease;
  border-bottom: 1px solid #f0f0f0;
}

.stock-option:hover {
  background: #f5f5f5;
}

.stock-option.selected {
  background: #e8f5e8;
}

.stock-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stock-symbol {
  font-weight: 600;
  color: #1a1a1a;
}

.stock-name {
  font-size: 12px;
  color: #666;
}

.stock-checkbox {
  width: 20px;
  height: 20px;
  border: 2px solid #4CAF50;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #4CAF50;
  font-weight: bold;
}

.dialog-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.cancel-btn,
.submit-btn {
  padding: 12px 24px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s ease;
}

.cancel-btn {
  background: #f5f5f5;
  color: #666;
}

.cancel-btn:hover {
  background: #e0e0e0;
}

.submit-btn {
  background: #4CAF50;
  color: white;
}

.submit-btn:hover:not(:disabled) {
  background: #45a049;
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .goals-container {
    padding: 16px;
  }
  
  .goals-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }
  
  .dialog {
    width: 95%;
    padding: 16px;
  }
}
</style>
