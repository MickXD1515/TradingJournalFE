<script setup lang="ts">
import { onMounted, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { usePortfolioStore } from 'stores/PortfolioStore';
import { useAuthStore } from 'stores/AuthStore';
import type { Portfolio } from 'stores/PortfolioStore';

const router = useRouter();
const $q = useQuasar();
const store = usePortfolioStore();
const authStore = useAuthStore();

// Tier limits constants
const TIER_LIMITS: Record<string, number> = {
  PACK_159: 1,
  PACK_279: 3,
  PACK_399: 5,
};

// Computed properties for portfolio quota
const maxPortfolios = computed(() => {
  const tier = authStore.user?.subscription_tier || 'PACK_159';
  return TIER_LIMITS[tier] || 1;
});

const currentPortfoliosCount = computed(() => store.portfolios.length);

const hasReachedLimit = computed(() => currentPortfoliosCount.value >= maxPortfolios.value);

onMounted(() => {
  if (!store.hasLoadedData) {
    void store.loadPortfolios();
  }
});

// ==========================================
// Form State for Creating Portfolio
// ==========================================
const createDialog = ref(false);
const portForm = ref({
  name: '',
  initial_balance: null as number | null,
});

const openCreateDialog = () => {
  if (hasReachedLimit.value) {
    $q.notify({
      type: 'warning',
      message: `You have reached your portfolio limit (${currentPortfoliosCount.value}/${maxPortfolios.value}). Please upgrade your plan to create more portfolios.`,
      position: 'top',
      timeout: 5000,
      actions: [
        { label: 'Upgrade Plan', color: 'white', handler: () => { void router.push('/Upgrade'); } }
      ]
    });
    return;
  }
  
  portForm.value = { name: '', initial_balance: null };
  createDialog.value = true;
};

const submitCreatePortfolio = async () => {
  if (portForm.value.name && portForm.value.initial_balance !== null) {
    try {
      await store.createPortfolio(portForm.value.name, portForm.value.initial_balance);
      createDialog.value = false;
      $q.notify({ type: 'positive', message: 'Portfolio created successfully.', position: 'top' });
    } catch (error: unknown) {
      $q.notify({ 
        type: 'warning', 
        message: error instanceof Error ? error.message : 'Failed to create portfolio.', 
        position: 'top',
        timeout: 5000,
        actions: [
          { label: 'Upgrade Plan', color: 'white', handler: () => { void router.push('/Upgrade'); } }
        ]
      });
    }
  } else {
    $q.notify({ type: 'warning', message: 'Please fill in all required fields.', position: 'top' });
  }
};

// ==========================================
// Form State for Editing Portfolio
// ==========================================
const editDialog = ref(false);
const editForm = ref({
  id: 0,
  name: '',
  initial_balance: null as number | null,
});

const openEditDialog = (port: Portfolio) => {
  editForm.value = {
    id: port.id,
    name: port.name,
    initial_balance: port.initial_balance,
  };
  editDialog.value = true;
};

const submitEditPortfolio = () => {
  if (editForm.value.name && editForm.value.initial_balance !== null) {
    void store.updatePortfolio(
      editForm.value.id,
      editForm.value.name,
      editForm.value.initial_balance,
    );
    editDialog.value = false;
    $q.notify({ type: 'positive', message: 'Portfolio updated successfully.', position: 'top' });
  } else {
    $q.notify({ type: 'warning', message: 'Please fill in all required fields.', position: 'top' });
  }
};

// ==========================================
// Form State for Deleting Portfolio
// ==========================================
const deleteDialog = ref(false);
const portToDelete = ref<Portfolio | null>(null);

const confirmDelete = (port: Portfolio) => {
  portToDelete.value = port;
  deleteDialog.value = true;
};

const submitDelete = () => {
  if (portToDelete.value) {
    void store.deletePortfolio(portToDelete.value.id);
    deleteDialog.value = false;
    $q.notify({ type: 'positive', message: 'Portfolio deleted successfully.', position: 'top' });
  }
};

const selectPort = (id: number) => {
  store.selectPortfolio(id);
  $q.notify({
    type: 'positive',
    message: 'Portfolio selected.',
    icon: 'check_circle',
    position: 'top',
  });
};

// ==========================================
// Utils
// ==========================================
const calculateGrowth = (current: number, initial: number) => {
  if (initial === 0) return 0;
  return (((current - initial) / initial) * 100).toFixed(2);
};
</script>

<template>
  <q-page class="portfolio-page" :class="{ 'dark-theme': $q.dark.isActive }">
    <!-- Professional Header Section -->
    <div class="page-header">
      <div class="header-content">
        <div class="header-text">
          <h1 class="page-title">My Portfolios</h1>
          <p class="page-subtitle">Manage all your trading accounts in one place</p>
          
          <!-- Portfolio Quota Display -->
          <div class="quota-display">
            <q-badge 
              :color="hasReachedLimit ? 'negative' : 'positive'" 
              class="quota-badge"
            >
              <q-icon name="folder" class="q-mr-xs" />
              Portfolios Used: {{ currentPortfoliosCount }} / {{ maxPortfolios }}
            </q-badge>
            <span class="quota-text">
              {{ authStore.user?.subscription_tier || 'PACK_159' }} Plan
            </span>
          </div>
        </div>
        
        <!-- Premium CTA Button -->
        <q-btn
          unelevated
          :icon="hasReachedLimit ? 'lock' : 'add_circle_outline'"
          :label="hasReachedLimit ? 'Upgrade Plan' : 'Create Portfolio'"
          :color="hasReachedLimit ? 'negative' : 'primary'"
          class="create-portfolio-btn"
          @click="hasReachedLimit ? router.push('/Upgrade') : openCreateDialog()"
        />
      </div>
    </div>

    <!-- Portfolio Grid Layout -->
    <div class="portfolios-grid" v-if="store.portfolios.length > 0">
      <div 
        class="portfolio-card" 
        v-for="port in store.portfolios" 
        :key="port.id"
        :class="{ 'active-portfolio': store.activePortId === port.id }"
        @click="selectPort(port.id)"
      >
        <!-- Card Header -->
        <div class="card-header">
          <div class="portfolio-info">
            <h3 class="portfolio-name">{{ port.name }}</h3>
            <span class="created-date">
              Created: {{ new Date(port.created_at).toLocaleDateString() }}
            </span>
          </div>
          
          <div class="card-actions">
            <q-badge
              v-if="store.activePortId === port.id"
              class="active-badge"
            >
              <q-icon name="check_circle" size="12px" />
              ACTIVE
            </q-badge>
            
            <div class="action-buttons">
              <q-btn
                flat
                round
                dense
                icon="edit"
                class="action-btn edit-btn"
                @click.stop="openEditDialog(port)"
              >
                <q-tooltip>Edit Portfolio</q-tooltip>
              </q-btn>
              
              <q-btn
                flat
                round
                dense
                icon="delete_outline"
                class="action-btn delete-btn"
                @click.stop="confirmDelete(port)"
              >
                <q-tooltip>Delete Portfolio</q-tooltip>
              </q-btn>
            </div>
          </div>
        </div>

        <!-- Card Body -->
        <div class="card-body">
          <div class="balance-info">
            <div class="balance-item">
              <span class="label">Initial Balance</span>
              <span class="value initial-value">
                ${{ port.initial_balance.toLocaleString(undefined, { minimumFractionDigits: 2 }) }}
              </span>
            </div>
            
            <div class="balance-item current">
              <span class="label">Current Balance</span>
              <span class="value current-value">
                ${{ port.current_balance.toLocaleString(undefined, { minimumFractionDigits: 2 }) }}
              </span>
            </div>
          </div>

          <q-separator class="divider" />

          <div class="performance-info">
            <span class="performance-label">Growth / P&L</span>
            <div 
              class="performance-value"
              :class="port.current_balance >= port.initial_balance ? 'positive' : 'negative'"
            >
              <q-icon 
                :name="port.current_balance >= port.initial_balance ? 'trending_up' : 'trending_down'"
                size="16px"
              />
              {{ port.current_balance >= port.initial_balance ? '+' : '' }}
              {{ calculateGrowth(port.current_balance, port.initial_balance) }}%
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="empty-state">
      <div class="empty-content">
        <q-icon name="account_balance_wallet" size="64px" class="empty-icon" />
        <h3 class="empty-title">No Portfolios Yet</h3>
        <p class="empty-description">
          Create your first portfolio to start tracking your trading performance
        </p>
        <q-btn
          unelevated
          icon="add_circle_outline"
          label="Create Your First Portfolio"
          class="create-first-portfolio-btn"
          @click="openCreateDialog"
        />
      </div>
    </div>

    <!-- Create Portfolio Dialog -->
    <q-dialog v-model="createDialog" persistent backdrop-filter="blur(8px)">
      <q-card class="dialog-card premium-card" style="background-color: var(--bg-card, #1e293b); color: var(--text-primary, #f8fafc);">
        <q-card-section class="dialog-header">
          <div class="dialog-title">Create New Portfolio</div>
          <q-btn 
            icon="close" 
            flat 
            round 
            dense 
            v-close-popup 
            class="close-btn"
          />
        </q-card-section>

        <q-card-section class="dialog-body">
          <div class="form-group">
            <label class="form-label">Portfolio Name</label>
            <q-input
              outlined
              :dark="$q.dark.isActive"
              v-model="portForm.name"
              placeholder="e.g., Crypto Scalping"
              autofocus
              class="form-input"
            />
          </div>

          <div class="form-group">
            <label class="form-label">Initial Balance ($)</label>
            <q-input
              outlined
              :dark="$q.dark.isActive"
              v-model.number="portForm.initial_balance"
              type="number"
              min="0"
              placeholder="0.00"
              class="form-input"
            />
          </div>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="Cancel" class="cancel-btn" v-close-popup />
          <q-btn
            unelevated
            label="Create Portfolio"
            class="submit-btn"
            @click="submitCreatePortfolio"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Edit Portfolio Dialog -->
    <q-dialog v-model="editDialog" persistent backdrop-filter="blur(8px)">
      <q-card class="dialog-card" style="background-color: var(--bg-card, #1e293b); color: var(--text-primary, #f8fafc);">
        <q-card-section class="dialog-header">
          <div class="dialog-title">Edit Portfolio</div>
          <q-btn 
            icon="close" 
            flat 
            round 
            dense 
            v-close-popup 
            class="close-btn"
          />
        </q-card-section>

        <q-card-section class="dialog-body">
          <div class="form-group">
            <label class="form-label">Portfolio Name</label>
            <q-input
              outlined
              :dark="$q.dark.isActive"
              v-model="editForm.name"
              autofocus
              class="form-input"
            />
          </div>

          <div class="form-group">
            <label class="form-label">Initial Balance ($)</label>
            <q-input
              outlined
              :dark="$q.dark.isActive"
              v-model.number="editForm.initial_balance"
              type="number"
              min="0"
              class="form-input"
            />
          </div>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="Cancel" class="cancel-btn" v-close-popup />
          <q-btn
            unelevated
            label="Save Changes"
            class="submit-btn"
            @click="submitEditPortfolio"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Delete Confirmation Dialog -->
    <q-dialog v-model="deleteDialog" persistent backdrop-filter="blur(8px)">
      <q-card class="dialog-card delete-dialog" style="background-color: var(--bg-card, #1e293b); color: var(--text-primary, #f8fafc);">
        <q-card-section class="dialog-header">
          <div class="dialog-title text-negative">Confirm Deletion</div>
          <q-btn 
            icon="close" 
            flat 
            round 
            dense 
            v-close-popup 
            class="close-btn"
          />
        </q-card-section>

        <q-card-section class="dialog-body">
          <div class="delete-content">
            <p class="delete-message">
              Are you sure you want to delete 
              <span class="portfolio-name-highlight">"{{ portToDelete?.name }}"</span>?
            </p>
            <p class="delete-warning">
              All trading data in this portfolio will be permanently lost.
            </p>
          </div>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="Cancel" class="cancel-btn" v-close-popup />
          <q-btn
            unelevated
            label="Delete Portfolio"
            color="negative"
            class="delete-submit-btn"
            @click="submitDelete"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<style scoped>
/* ==========================================
   MODERN FIN-TECH CSS VARIABLES (LIGHT/DARK THEME)
   ========================================== */
.portfolio-page {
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

.portfolio-page.dark-theme {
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
  --shadow-md: 0 4px 15px -3px rgb(0 0 0 / 0.4), 0 2px 6px -2px rgb(0 0 0 / 0.5);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -2px rgb(0 0 0 / 0.4);
  --shadow-hover: 0 20px 25px -5px rgb(0 0 0 / 0.6), 0 8px 10px -6px rgb(0 0 0 / 0.5);
}

/* ==========================================
   MODERN FIN-TECH LAYOUT & COMPONENTS
   ========================================== */

/* Page Header */
.page-header {
  margin-bottom: 32px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  flex-wrap: wrap;
}

.header-text {
  flex: 1;
  min-width: 300px;
}

.page-title {
  font-size: 32px;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.025em;
  margin: 0 0 8px 0;
}

.page-subtitle {
  font-size: 16px;
  color: var(--text-secondary);
  margin: 0 0 16px 0;
  line-height: 1.5;
}

.quota-display {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.quota-badge {
  border-radius: 9999px !important;
  font-weight: 700 !important;
  font-size: 12px !important;
  padding: 6px 12px !important;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border: 1px solid transparent;
  transition: var(--transition);
}

.quota-text {
  font-size: 14px;
  color: var(--text-muted);
  font-weight: 600;
}

.create-portfolio-btn {
  background: var(--gradient-primary) !important;
  border-radius: 9999px !important;
  font-weight: 700 !important;
  padding: 12px 24px !important;
  transition: var(--transition);
  position: relative;
  overflow: hidden;
}

.create-portfolio-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.6s ease;
}

.create-portfolio-btn:hover::before {
  left: 100%;
}

.create-portfolio-btn:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

/* Portfolio Grid & Cards */
.portfolios-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.portfolio-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  position: relative;
  overflow: hidden;
  cursor: pointer;
}

.portfolio-card::before {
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

.portfolio-card:hover::before {
  opacity: 1;
}

.portfolio-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.portfolio-card.active-portfolio {
  border-color: var(--primary-accent);
  box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.1), var(--shadow-md);
}

.portfolio-card.active-portfolio::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--gradient-primary);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
  gap: 16px;
}

.portfolio-info {
  flex: 1;
  min-width: 0;
}

.portfolio-name {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 4px 0;
  letter-spacing: -0.025em;
}

.created-date {
  font-size: 14px;
  color: var(--text-muted);
  font-weight: 500;
}

.card-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.active-badge {
  background: var(--gradient-success) !important;
  color: white !important;
  border: 1px solid rgba(16, 185, 129, 0.3) !important;
  box-shadow: 0 0 20px rgba(16, 185, 129, 0.2) !important;
  border-radius: 9999px !important;
  font-weight: 700 !important;
  font-size: 10px !important;
  padding: 4px 8px !important;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.action-buttons {
  display: flex;
  gap: 4px;
}

.action-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px !important;
  background: var(--bg-card-soft) !important;
  color: var(--text-secondary) !important;
  transition: var(--transition);
}

.action-btn:hover {
  background: var(--bg-hover) !important;
  color: var(--text-primary) !important;
  transform: translateY(-1px);
}

.edit-btn:hover {
  background: rgba(79, 70, 229, 0.1) !important;
  color: var(--primary-accent) !important;
}

.delete-btn:hover {
  background: rgba(239, 68, 68, 0.1) !important;
  color: var(--loss-color) !important;
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.balance-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.balance-item {
  flex: 1;
  min-width: 0;
}

.balance-label {
  font-size: 12px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 600;
  margin-bottom: 4px;
}

.balance-value {
  font-size: 20px;
  font-weight: 800 !important;
  color: var(--text-primary);
  letter-spacing: -0.025em !important;
  line-height: 1.1;
}

.initial-value {
  color: var(--text-secondary);
}

.current-value {
  color: var(--text-primary);
  font-weight: 800 !important;
  letter-spacing: -0.025em !important;
}

.balance-value.profit {
  color: var(--profit-color);
  background: linear-gradient(135deg, var(--profit-color), #059669);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.balance-value.loss {
  color: var(--loss-color);
  background: linear-gradient(135deg, var(--loss-color), #dc2626);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.growth-badge {
  border-radius: 9999px !important;
  font-weight: 700 !important;
  font-size: 12px !important;
  padding: 6px 12px !important;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border: 1px solid transparent;
  transition: var(--transition);
}

.growth-badge.positive {
  background: var(--profit-bg) !important;
  color: var(--profit-color) !important;
  border-color: var(--profit-color) !important;
}

.growth-badge.negative {
  background: var(--loss-bg) !important;
  color: var(--loss-color) !important;
  border-color: var(--loss-color) !important;
}

/* Dialog Styles - Glassmorphism */
.dialog-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-lg);
  backdrop-filter: blur(8px);
  min-width: 400px;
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

.delete-dialog {
  border-color: var(--loss-color) !important;
  box-shadow: 0 0 0 1px rgba(239, 68, 68, 0.1), var(--shadow-lg) !important;
}

.delete-content {
  text-align: center;
  padding: 16px 0;
}

.delete-message {
  font-size: 16px;
  color: var(--text-primary);
  margin: 0 0 12px 0;
  line-height: 1.5;
}

.portfolio-name-highlight {
  font-weight: 700;
  color: var(--loss-color);
}

.delete-warning {
  font-size: 14px;
  color: var(--text-muted);
  margin: 0;
  line-height: 1.5;
}

.delete-submit-btn {
  background: var(--gradient-danger) !important;
  border-radius: var(--border-radius) !important;
  font-weight: 700 !important;
  transition: var(--transition);
}

.delete-submit-btn:hover {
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
  color: var(--text-secondary) !important;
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
  color: var(--text-secondary) !important;
  margin: 0 0 24px 0;
  line-height: 1.5;
}

/* Responsive Design */
@media (max-width: 1024px) {
  .portfolios-grid {
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  }
}

@media (max-width: 768px) {
  .portfolio-page {
    padding: 16px;
  }
  
  .header-content {
    flex-direction: column;
    align-items: stretch;
    gap: 20px;
  }
  
  .header-text {
    min-width: auto;
  }
  
  .page-title {
    font-size: 28px;
  }
  
  .quota-display {
    justify-content: center;
  }
  
  .create-portfolio-btn {
    width: 100%;
    justify-content: center;
  }
  
  .portfolios-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .portfolio-card {
    padding: 20px;
  }
  
  .card-header {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .card-actions {
    justify-content: space-between;
  }
  
  .balance-info {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .balance-value {
    font-size: 20px;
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
  .portfolio-page {
    padding: 12px;
  }
  
  .page-title {
    font-size: 24px;
  }
  
  .portfolio-card {
    padding: 16px;
  }
  
  .balance-value {
    font-size: 18px;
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
  .submit-btn,
  .delete-submit-btn {
    width: 100%;
  }
}
</style>
