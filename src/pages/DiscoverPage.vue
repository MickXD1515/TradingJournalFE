<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useQuasar } from 'quasar';
import { useLanguageStore } from 'stores/LanguageStore';
import { type StockRecommendation, getStockRecommendations } from 'src/services/aiAdvisor';

const $q = useQuasar();
const languageStore = useLanguageStore();

// ==============================
// State
// ==============================
const recommendations = ref<StockRecommendation[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);

// ==============================
// Methods
// ==============================
const loadRecommendations = async () => {
  try {
    loading.value = true;
    error.value = null;
    
    const data = await getStockRecommendations();
    recommendations.value = data;
  } catch (err) {
    console.error('Error loading stock recommendations:', err);
    error.value = languageStore.isThai 
      ? 'Failed to load AI recommendations' 
      : 'Failed to load AI recommendations';
    
    $q.notify({
      type: 'negative',
      message: error.value,
      position: 'top'
    });
  } finally {
    loading.value = false;
  }
};

// ==============================
// Lifecycle
// ==============================
onMounted(() => {
  void loadRecommendations();
});
</script>

<template>
  <q-page class="discover-page q-pa-md q-pa-sm-md">
    <!-- Header -->
    <div class="discover-header q-mb-xl">
      <div class="text-center">
        <h1 class="text-h4 text-weight-bolder text-main q-mb-md">
          {{ languageStore.isThai ? 'AI Market Picks' : 'AI Market Picks' }}
        </h1>
        <p class="text-subtitle1 text-muted q-mb-lg">
          {{ languageStore.isThai ? 'Discover growth stocks with AI-powered analysis' : 'Discover growth stocks with AI-powered analysis' }}
        </p>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="loading-container">
      <div class="text-center q-py-xl">
        <q-spinner-dots 
          color="primary" 
          size="3em" 
          class="q-mb-lg"
        />
        <div class="text-h6 text-weight-medium text-main q-mb-sm">
          {{ languageStore.isThai ? 'AI is scanning global markets...' : 'AI is scanning global markets...' }}
        </div>
        <div class="text-body2 text-muted">
          {{ languageStore.isThai ? 'Analyzing thousands of stocks for growth potential' : 'Analyzing thousands of stocks for growth potential' }}
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="error-container">
      <div class="text-center q-py-xl">
        <q-icon 
          name="error_outline" 
          color="negative" 
          size="4em" 
          class="q-mb-lg"
        />
        <div class="text-h6 text-weight-medium text-main q-mb-sm">
          {{ languageStore.isThai ? 'Unable to load recommendations' : 'Unable to load recommendations' }}
        </div>
        <div class="text-body2 text-muted q-mb-lg">
          {{ error }}
        </div>
        <q-btn
          color="primary"
          icon="refresh"
          :label="languageStore.isThai ? 'Try Again' : 'Try Again'"
          @click="void loadRecommendations()"
        />
      </div>
    </div>

    <!-- Recommendations Grid -->
    <div v-else class="recommendations-grid">
      <div
        v-for="recommendation in recommendations"
        :key="recommendation.symbol"
        class="recommendation-card"
      >
        <q-card class="dashboard-card h-full">
          <!-- Card Header -->
          <q-card-section class="card-header">
            <div class="row items-center justify-between q-mb-sm">
              <div class="col">
                <div class="text-h5 text-weight-bolder text-primary">
                  {{ recommendation.symbol }}
                </div>
                <div class="text-subtitle1 text-weight-medium text-main q-mt-xs">
                  {{ recommendation.name }}
                </div>
              </div>
              <div class="col-auto">
                <q-badge
                  color="primary"
                  :label="recommendation.sector"
                  class="sector-badge"
                />
              </div>
            </div>
          </q-card-section>

          <!-- Card Body -->
          <q-card-section class="card-body">
            <div class="reasoning-grid">
              <!-- Growth -->
              <div class="reasoning-item">
                <div class="reasoning-header">
                  <q-icon name="trending_up" color="positive" size="20px" class="q-mr-sm" />
                  <span class="text-subtitle2 text-weight-bold text-main">
                    {{ languageStore.isThai ? 'Growth' : 'Growth' }}
                  </span>
                </div>
                <div class="text-body2 text-muted q-mt-xs">
                  {{ recommendation.reasoning.growth }}
                </div>
              </div>

              <!-- Profitability -->
              <div class="reasoning-item">
                <div class="reasoning-header">
                  <q-icon name="attach_money" color="warning" size="20px" class="q-mr-sm" />
                  <span class="text-subtitle2 text-weight-bold text-main">
                    {{ languageStore.isThai ? 'Profitability' : 'Profitability' }}
                  </span>
                </div>
                <div class="text-body2 text-muted q-mt-xs">
                  {{ recommendation.reasoning.profit }}
                </div>
              </div>

              <!-- Customer Base -->
              <div class="reasoning-item">
                <div class="reasoning-header">
                  <q-icon name="people" color="info" size="20px" class="q-mr-sm" />
                  <span class="text-subtitle2 text-weight-bold text-main">
                    {{ languageStore.isThai ? 'Customer Base' : 'Customer Base' }}
                  </span>
                </div>
                <div class="text-body2 text-muted q-mt-xs">
                  {{ recommendation.reasoning.customerBase }}
                </div>
              </div>

              <!-- Liquidity -->
              <div class="reasoning-item">
                <div class="reasoning-header">
                  <q-icon name="water_drop" color="cyan" size="20px" class="q-mr-sm" />
                  <span class="text-subtitle2 text-weight-bold text-main">
                    {{ languageStore.isThai ? 'Liquidity' : 'Liquidity' }}
                  </span>
                </div>
                <div class="text-body2 text-muted q-mt-xs">
                  {{ recommendation.reasoning.liquidity }}
                </div>
              </div>
            </div>
          </q-card-section>

          <!-- Card Footer -->
          <q-card-section class="card-footer">
            <div class="ai-summary">
              <div class="text-caption text-weight-bold text-uppercase text-primary q-mb-sm">
                {{ languageStore.isThai ? 'AI Summary' : 'AI Summary' }}
              </div>
              <div class="text-body1 text-weight-medium text-main ai-summary-text">
                {{ recommendation.aiSummary }}
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="!loading && !error && recommendations.length === 0" class="empty-state">
      <div class="text-center q-py-xl">
        <q-icon 
          name="search_off" 
          color="muted" 
          size="4em" 
          class="q-mb-lg"
        />
        <div class="text-h6 text-weight-medium text-main q-mb-sm">
          {{ languageStore.isThai ? 'No recommendations available' : 'No recommendations available' }}
        </div>
        <div class="text-body2 text-muted">
          {{ languageStore.isThai ? 'Try again later for fresh AI insights' : 'Try again later for fresh AI insights' }}
        </div>
      </div>
    </div>
  </q-page>
</template>

<style scoped>
/* ==========================================================
   1. CSS Variables for Light & Dark Mode
========================================================== */
.discover-page {
  --bg-page: #f8fafc;
  --bg-card: #ffffff;
  --bg-card-soft: #f1f5f9;
  --text-main: #1e293b;
  --text-muted: #64748b;
  --text-body2: #475569;
  --border-color: #e2e8f0;
  --shadow-card: 0 4px 15px -3px rgba(0, 0, 0, 0.03), 0 2px 6px -2px rgba(0, 0, 0, 0.02);
  --shadow-hover: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.03);

  background-color: var(--bg-page);
  min-height: 100vh;
  color: var(--text-main);
  transition: background-color 0.3s ease;
}

:global(.body--dark) .discover-page, :global(.dark) .discover-page {
  --bg-page: #0f172a;
  --bg-card: #1e293b;
  --bg-card-soft: #334155;
  --text-main: #f8fafc;
  --text-muted: #94a3b8;
  --text-body2: #cbd5e1;
  --border-color: #334155;
  --shadow-card: 0 4px 15px -3px rgba(0, 0, 0, 0.3), 0 2px 6px -2px rgba(0, 0, 0, 0.4);
  --shadow-hover: 0 10px 15px -3px rgba(0, 0, 0, 0.4), 0 4px 6px -2px rgba(0, 0, 0, 0.4);
}

/* ==========================================================
   2. Typography & Utilities
========================================================== */
.text-main {
  color: var(--text-main);
}

.text-muted {
  color: var(--text-muted);
}

.text-body2 {
  color: var(--text-body2);
}

/* ==========================================================
   3. Header
========================================================== */
.discover-header {
  text-align: center;
  max-width: 800px;
  margin: 0 auto;
}

/* ==========================================================
   4. Loading & Error States
========================================================== */
.loading-container,
.error-container,
.empty-state {
  max-width: 600px;
  margin: 0 auto;
}

/* ==========================================================
   5. Recommendations Grid
========================================================== */
.recommendations-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 24px;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px;
}

.recommendation-card {
  transition: all 0.3s ease;
}

.recommendation-card:hover {
  transform: translateY(-4px);
}

.recommendation-card .dashboard-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* ==========================================================
   6. Card Structure
========================================================== */
.card-header {
  padding: 24px 24px 16px;
  border-bottom: 1px solid var(--border-color);
}

.card-body {
  flex: 1;
  padding: 24px;
}

.card-footer {
  padding: 20px 24px;
  border-top: 1px solid var(--border-color);
  background: var(--bg-card-soft);
}

.sector-badge {
  font-size: 12px;
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 16px;
}

/* ==========================================================
   7. Reasoning Grid
========================================================== */
.reasoning-grid {
  display: grid;
  gap: 20px;
}

.reasoning-item {
  padding: 16px;
  background: var(--bg-card-soft);
  border-radius: 12px;
  border: 1px solid var(--border-color);
  transition: all 0.2s ease;
}

.reasoning-item:hover {
  background: var(--bg-card);
  transform: translateY(-2px);
}

.reasoning-header {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

/* ==========================================================
   8. AI Summary
========================================================== */
.ai-summary {
  text-align: center;
}

.ai-summary-text {
  font-style: italic;
  line-height: 1.6;
  position: relative;
  padding: 0 20px;
}

.ai-summary-text::before {
  content: '"';
  position: absolute;
  left: 0;
  top: 0;
  font-size: 24px;
  color: var(--q-color-primary);
  opacity: 0.6;
}

.ai-summary-text::after {
  content: '"';
  position: absolute;
  right: 0;
  bottom: -8px;
  font-size: 24px;
  color: var(--q-color-primary);
  opacity: 0.6;
}

/* ==========================================================
   9. Cards & Structure
========================================================== */
.dashboard-card {
  background: var(--bg-card);
  border-radius: 16px;
  box-shadow: var(--shadow-card);
  border: 1px solid var(--border-color);
  transition: all 0.3s ease;
}

.dashboard-card:hover {
  box-shadow: var(--shadow-hover);
}

/* ==========================================================
   10. Responsive
========================================================== */
@media (max-width: 768px) {
  .recommendations-grid {
    grid-template-columns: 1fr;
    padding: 0 16px;
    gap: 16px;
  }
  
  .discover-header {
    padding: 0 16px;
  }
  
  .card-header,
  .card-body,
  .card-footer {
    padding-left: 20px;
    padding-right: 20px;
  }
  
  .reasoning-grid {
    gap: 16px;
  }
  
  .reasoning-item {
    padding: 12px;
  }
}

@media (max-width: 480px) {
  .card-header,
  .card-body,
  .card-footer {
    padding-left: 16px;
    padding-right: 16px;
  }
  
  .reasoning-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
}
</style>
