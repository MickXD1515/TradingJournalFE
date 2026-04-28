<script setup lang="ts">
import { onMounted, computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useAuthStore } from 'stores/AuthStore';
import { useLanguageStore } from 'stores/LanguageStore';

const router = useRouter();
const route = useRoute();
const $q = useQuasar();
const authStore = useAuthStore();
const languageStore = useLanguageStore();

// Check if this is onboarding flow
const isOnboarding = computed(() => route.query.onboarding === 'true');

// Billing cycle ref
const billingCycle = ref<'monthly' | 'annually'>('monthly');

// Processing state for button-level loading
const processingPlanId = ref<string | null>(null);

// Tier limits constants
const TIER_LIMITS: Record<string, number> = {
  PACK_159: 1,
  PACK_279: 3,
  PACK_399: 5,
  PACK_699: 999,
};

// Pricing plans data
const pricingPlans = [
  {
    id: 'PACK_159',
    name: 'Starter',
    basePrice: 159,
    portfolios: 1,
    features: [
      '1 Portfolio',
      'Basic Trading Analytics',
      'Monthly Reports',
      'Email Support'
    ],
    popular: false,
    color: 'grey-7'
  },
  {
    id: 'PACK_279',
    name: 'Professional',
    basePrice: 279,
    portfolios: 3,
    features: [
      '3 Portfolios',
      'Advanced Analytics',
      'Weekly Reports',
      'Priority Support',
      'Custom Strategies'
    ],
    popular: true,
    color: 'primary'
  },
  {
    id: 'PACK_399',
    name: 'Enterprise',
    basePrice: 399,
    portfolios: 5,
    features: [
      '5 Portfolios',
      'Premium Analytics',
      'Daily Reports',
      '24/7 Phone Support',
      'API Access',
      'Custom Integrations'
    ],
    popular: false,
    color: 'secondary'
  },
  {
    id: 'PACK_699',
    name: 'Ultra',
    basePrice: 699,
    portfolios: 'Unlimited',
    features: [
      'Unlimited Portfolios',
      'AI Auto-Trading Signals',
      'Dedicated Manager',
      'API Write Access',
      'Zero Trading Fees'
    ],
    popular: false,
    color: 'purple'
  }
];

// Get current user tier
const currentTier = computed(() => authStore.user?.subscription_tier || 'PACK_159');

// Check if plan is current plan
const isCurrentPlan = (planId: string) => planId === currentTier.value;

// Check if plan is upgrade
const isUpgrade = (planId: string) => {
  const currentLimit = TIER_LIMITS[currentTier.value] || 1;
  const planLimit = TIER_LIMITS[planId] || 1;
  return planLimit > currentLimit;
};

// Display plans with billing cycle calculations
const displayPlans = computed(() => {
  return pricingPlans.map(plan => ({
    ...plan,
    price: billingCycle.value === 'annually' 
      ? Math.round(plan.basePrice * 0.8)
      : plan.basePrice
  }));
});

// Simulate upgrade process
const simulateUpgrade = (planId: string, planName: string) => {
  if (isCurrentPlan(planId)) {
    $q.notify({
      type: 'info',
      message: `You are already subscribed to the ${planName} plan.`,
      position: 'top'
    });
    return;
  }

  if (!isUpgrade(planId)) {
    $q.notify({
      type: 'warning',
      message: 'Please select a higher tier plan to upgrade.',
      position: 'top'
    });
    return;
  }

  // Set processing state
  processingPlanId.value = planId;

  // Simulate payment processing
  setTimeout(() => {
    // Clear processing state
    processingPlanId.value = null;
    
    // Update subscription tier
    authStore.updateSubscriptionTier(planId);
    
    // Show success notification
    $q.notify({
      type: 'positive',
      message: `Successfully upgraded to ${planName} plan!`,
      position: 'top',
      timeout: 3000
    });
    
    // Redirect to portfolio page
    void router.push('/Portfolio');
  }, 1500);
};

onMounted(() => {
  // Force dark mode
  $q.dark.set(true);
});
</script>

<template>
  <q-page class="upgrade-page">
    <!-- Header Section -->
    <div class="page-header">
      <div class="header-content">
        <div class="header-text">
          <h1 class="page-title">{{ isOnboarding ? 'Choose Your Plan to Get Started' : 'Upgrade Your Plan' }}</h1>
          <p class="page-subtitle">Unlock more portfolio features and advanced analytics</p>
          
          <!-- Current Plan Display -->
          <div class="current-plan-display">
            <q-badge color="primary" class="current-plan-badge">
              <q-icon name="workspace_premium" class="q-mr-xs" />
              Current Plan: {{ pricingPlans.find(p => p.id === currentTier)?.name || 'Starter' }}
            </q-badge>
            <span class="current-plan-text">
              {{ TIER_LIMITS[currentTier] || 1 }} Portfolio{{ (TIER_LIMITS[currentTier] || 1) > 1 ? 's' : '' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Pricing Cards -->
    <div class="pricing-container">
      <!-- Billing Toggle -->
      <div class="billing-toggle-container">
        <q-btn-toggle
          v-model="billingCycle"
          :options="[
            { label: languageStore.isThai ? 'รายเดือน' : 'Monthly', value: 'monthly' },
            { label: languageStore.isThai ? 'รายปี (ประหยัด 20%)' : 'Annually (Save 20%)', value: 'annually' }
          ]"
          rounded
          glossy
          color="primary"
          class="billing-toggle"
        />
      </div>
      
      <div class="pricing-grid">
        <div 
          v-for="plan in displayPlans" 
          :key="plan.id"
          class="pricing-card"
          :class="{ 
            'current-plan': isCurrentPlan(plan.id),
            'popular-plan': plan.popular,
            'upgrade-plan': isUpgrade(plan.id),
            'ultra-plan': plan.id === 'PACK_699'
          }"
        >
          <!-- Popular Badge -->
          <div v-if="plan.popular" class="popular-badge">
            <q-badge color="warning" text-color="black" class="popular-badge-inner">
              MOST POPULAR
            </q-badge>
          </div>

          <!-- Current Plan Badge -->
          <div v-if="isCurrentPlan(plan.id)" class="current-badge">
            <q-badge color="positive" class="current-badge-inner">
              CURRENT PLAN
            </q-badge>
          </div>

          <!-- Card Header -->
          <div class="card-header">
            <h3 class="plan-name">{{ plan.name }}</h3>
            <div class="plan-price">
              <span class="price-symbol">฿</span>
              <span class="price-amount">{{ displayPlans.find(p => p.id === plan.id)?.price || plan.basePrice }}</span>
              <span class="price-period">{{ languageStore.isThai ? '/เดือน' : '/month' }}</span>
            </div>
            <div class="usd-price text-grey q-mb-md text-weight-medium">
              (≈ ${{ ((displayPlans.find(p => p.id === plan.id)?.price || plan.basePrice) / 34).toFixed(2) }} USD)
            </div>
            <div class="plan-portfolios">
              <q-icon name="folder" class="q-mr-xs" />
              <template v-if="plan.portfolios === 'Unlimited'">
                <q-icon name="all_inclusive" class="q-mr-xs" />
                {{ languageStore.isThai ? 'ไม่จำกัด' : 'Unlimited' }}
              </template>
              <template v-else>
                {{ plan.portfolios }} {{ languageStore.isThai ? 'พอร์ตฟอลิโอ' : 'Portfolios' }}
              </template>
            </div>
          </div>

          <!-- Features List -->
          <div class="card-features">
            <div 
              v-for="feature in plan.features" 
              :key="feature"
              class="feature-item"
            >
              <q-icon 
                :name="isCurrentPlan(plan.id) ? 'check_circle' : 'radio_button_unchecked'" 
                :color="isCurrentPlan(plan.id) ? 'positive' : 'grey-6'"
                class="q-mr-sm"
              />
              <span :class="{ 'feature-active': isCurrentPlan(plan.id) }">
                {{ feature }}
              </span>
            </div>
          </div>

          <!-- Action Button -->
          <div class="card-action">
            <q-btn
              v-if="isCurrentPlan(plan.id)"
              dense
              :color="isOnboarding ? 'primary' : 'positive'"
              :icon="isOnboarding ? 'arrow_forward' : 'check'"
              :label="isOnboarding ? 'Select & Continue' : 'Current Plan'"
              class="action-btn current-btn"
              :disable="!isOnboarding"
              @click="isOnboarding ? router.push('/Portfolio') : null"
            />
            <q-btn
              v-else-if="isUpgrade(plan.id)"
              unelevated
              :color="plan.color"
              icon="upgrade"
              :label="`Upgrade to ${plan.name}`"
              class="action-btn upgrade-btn"
              :loading="processingPlanId === plan.id"
              :disable="processingPlanId !== null"
              @click="simulateUpgrade(plan.id, plan.name)"
            />
            <q-btn
              v-else
              flat
              dense
              color="grey-6"
              icon="block"
              label="Downgrade"
              class="action-btn downgrade-btn"
              disable
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Feature Comparison -->
    <div class="comparison-container">
      <q-expansion-item
        icon="compare_arrows"
        label="Compare All Features"
        class="comparison-accordion"
        :dark="$q.dark.isActive"
      >
        <q-card class="comparison-card" :dark="$q.dark.isActive">
          <q-card-section>
            <div class="comparison-table-wrapper">
              <table class="comparison-table">
                <thead>
                  <tr>
                    <th class="feature-header">Feature</th>
                    <th class="plan-header starter-header">
                      <div class="plan-header-content">
                        <div class="plan-name">Starter</div>
                        <div class="plan-price">฿159/mo (≈$4.67)</div>
                      </div>
                    </th>
                    <th class="plan-header professional-header">
                      <div class="plan-header-content">
                        <div class="plan-name">Professional</div>
                        <div class="plan-price">฿279/mo (≈$8.20)</div>
                        <q-badge color="warning" text-color="black" class="popular-badge-table">
                          MOST POPULAR
                        </q-badge>
                      </div>
                    </th>
                    <th class="plan-header enterprise-header">
                      <div class="plan-header-content">
                        <div class="plan-name">Enterprise</div>
                        <div class="plan-price">฿399/mo (≈$11.73)</div>
                      </div>
                    </th>
                    <th class="plan-header ultra-header">
                      <div class="plan-header-content">
                        <div class="plan-name">Ultra</div>
                        <div class="plan-price">฿699/mo (≈$20.55)</div>
                        <q-badge color="purple" text-color="white" class="ultra-badge-table">
                          VIP
                        </q-badge>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="feature-cell">Portfolios</td>
                    <td class="value-cell">1</td>
                    <td class="value-cell">3</td>
                    <td class="value-cell">5</td>
                    <td class="value-cell ultra-cell">
                      <q-icon name="all_inclusive" color="purple" />
                      Unlimited
                    </td>
                  </tr>
                  <tr>
                    <td class="feature-cell">Trading Analytics</td>
                    <td class="value-cell">
                      <q-icon name="check" color="positive" />
                      Basic
                    </td>
                    <td class="value-cell">
                      <q-icon name="check" color="positive" />
                      Advanced
                    </td>
                    <td class="value-cell">
                      <q-icon name="check" color="positive" />
                      Premium
                    </td>
                    <td class="value-cell ultra-cell">
                      <q-icon name="check" color="purple" />
                      AI-Powered
                    </td>
                  </tr>
                  <tr>
                    <td class="feature-cell">Reports</td>
                    <td class="value-cell">Monthly</td>
                    <td class="value-cell">Weekly</td>
                    <td class="value-cell">Daily</td>
                    <td class="value-cell ultra-cell">
                      <q-icon name="check" color="purple" />
                      Real-time
                    </td>
                  </tr>
                  <tr>
                    <td class="feature-cell">Support Level</td>
                    <td class="value-cell">Email</td>
                    <td class="value-cell">Priority</td>
                    <td class="value-cell">
                      <q-icon name="check" color="positive" />
                      24/7 Phone
                    </td>
                    <td class="value-cell ultra-cell">
                      <q-icon name="check" color="purple" />
                      Dedicated Manager
                    </td>
                  </tr>
                  <tr>
                    <td class="feature-cell">API Access</td>
                    <td class="value-cell">
                      <q-icon name="close" color="negative" />
                      <span class="no-feature">No</span>
                    </td>
                    <td class="value-cell">
                      <q-icon name="close" color="negative" />
                      <span class="no-feature">No</span>
                    </td>
                    <td class="value-cell">
                      <q-icon name="check" color="positive" />
                      Read Only
                    </td>
                    <td class="value-cell ultra-cell">
                      <q-icon name="check" color="purple" />
                      Write Access
                    </td>
                  </tr>
                  <tr>
                    <td class="feature-cell">Custom Strategies</td>
                    <td class="value-cell">
                      <q-icon name="close" color="negative" />
                      <span class="no-feature">No</span>
                    </td>
                    <td class="value-cell">
                      <q-icon name="check" color="positive" />
                      Basic
                    </td>
                    <td class="value-cell">
                      <q-icon name="check" color="positive" />
                      Advanced
                    </td>
                    <td class="value-cell ultra-cell">
                      <q-icon name="check" color="purple" />
                      Auto-Trading
                    </td>
                  </tr>
                  <tr>
                    <td class="feature-cell">Custom Integrations</td>
                    <td class="value-cell">
                      <q-icon name="close" color="negative" />
                      <span class="no-feature">No</span>
                    </td>
                    <td class="value-cell">
                      <q-icon name="close" color="negative" />
                      <span class="no-feature">No</span>
                    </td>
                    <td class="value-cell">
                      <q-icon name="check" color="positive" />
                      Full Access
                    </td>
                    <td class="value-cell ultra-cell">
                      <q-icon name="check" color="purple" />
                      Zero Fees
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </q-card-section>
        </q-card>
      </q-expansion-item>
    </div>

    <!-- Back Button -->
    <div class="back-section">
      <q-btn
        flat
        color="grey-6"
        icon="arrow_back"
        label="Back to Portfolios"
        class="back-btn"
        @click="router.push('/Portfolio')"
      />
    </div>
  </q-page>
</template>

<style lang="scss" scoped>
.upgrade-page {
  padding: 2rem;
  min-height: 100vh;
  background: var(--q-dark-page);
}

.page-header {
  margin-bottom: 3rem;
}

.header-content {
  text-align: center;
}

.header-text {
  max-width: 600px;
  margin: 0 auto;
}

.page-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: var(--q-dark-text);
  margin: 0 0 1rem 0;
  line-height: 1.2;
}

.page-subtitle {
  font-size: 1.125rem;
  color: var(--q-dark-text-secondary);
  margin: 0 0 1.5rem 0;
  line-height: 1.5;
}

.current-plan-display {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 1rem;
}

.current-plan-badge {
  font-size: 0.875rem;
  font-weight: 600;
  padding: 0.5rem 1rem;
}

.current-plan-text {
  font-size: 0.875rem;
  color: var(--q-dark-text-secondary);
  font-weight: 500;
}

.pricing-container {
  max-width: 1200px;
  margin: 0 auto;
}

.pricing-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 2rem;
  margin-bottom: 3rem;
}

.pricing-card {
  background: var(--q-dark-page);
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
  border-radius: 16px;
  padding: 2rem;
  position: relative;
  transition: all 0.3s ease;
  height: 100%;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(10px);

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.3);
  }

  body.body--dark .pricing-card {
    background: rgba(30, 41, 59, 0.8) !important; /* Lighter than page bg */
  }

  @keyframes glow-pulse {
    0%, 100% { opacity: 0.5; }
    50% { opacity: 1; }
  }

  &.popular-plan {
    transform: scale(1.03);
    border: 2px solid var(--q-primary) !important;
    box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.1), 0 20px 40px -10px rgba(79, 70, 229, 0.3) !important;
    position: relative;
    z-index: 10;
    
    &::before {
      content: '';
      position: absolute;
      top: -2px;
      left: -2px;
      right: -2px;
      bottom: -2px;
      background: linear-gradient(45deg, var(--q-primary), rgba(79, 70, 229, 0.3), var(--q-primary));
      border-radius: 16px;
      z-index: -1;
      animation: glow-pulse 2s ease-in-out infinite;
    }
  }

  &.current-plan {
    border-color: var(--q-positive);
    background: linear-gradient(135deg, var(--q-dark-surface), rgba(76, 175, 80, 0.05));
  }

  &.upgrade-plan {
    border-color: var(--q-primary);
    background: linear-gradient(135deg, var(--q-dark-surface), rgba(33, 150, 243, 0.05));
  }

  &.ultra-plan {
    border: 2px solid transparent;
    background: linear-gradient(135deg, var(--q-dark-surface), rgba(147, 51, 234, 0.05));
    position: relative;
    z-index: 15;
    
    &::before {
      content: '';
      position: absolute;
      top: -2px;
      left: -2px;
      right: -2px;
      bottom: -2px;
      background: linear-gradient(45deg, #9333ea, #fbbf24, #9333ea, #fbbf24, #9333ea);
      background-size: 400% 400%;
      border-radius: 16px;
      z-index: -1;
      animation: ultra-glow 3s ease-in-out infinite;
    }
    
    &:hover {
      transform: translateY(-4px) scale(1.02);
      box-shadow: 0 20px 40px rgba(147, 51, 234, 0.4), 0 0 0 4px rgba(251, 191, 36, 0.3);
      
      &::before {
        animation-duration: 1.5s;
        background-size: 200% 200%;
      }
    }
  }

  @keyframes ultra-glow {
    0%, 100% { 
      background-position: 0% 50%;
      opacity: 0.8;
    }
    50% { 
      background-position: 100% 50%;
      opacity: 1;
    }
  }
}

.popular-badge {
  position: absolute;
  top: -12px;
  left: 50%;
  transform: translateX(-50%);
}

.popular-badge-inner {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.25rem 0.75rem;
}

.current-badge {
  position: absolute;
  top: 1rem;
  right: 1rem;
}

.current-badge-inner {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.25rem 0.75rem;
}

.card-header {
  text-align: center;
  margin-bottom: 2rem;
}

.plan-name {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--q-dark-text);
  margin: 0 0 1rem 0;
}

.plan-price {
  display: flex;
  align-items: baseline;
  justify-content: center;
  margin-bottom: 0.5rem;
}

.price-symbol {
  font-size: 1.25rem;
  color: var(--q-primary);
  font-weight: 600;
}

.price-amount {
  font-size: 3rem;
  font-weight: 800;
  color: var(--q-dark-text);
  line-height: 1;
}

.price-period {
  font-size: 1rem;
  color: var(--q-dark-text-secondary);
  margin-left: 0.25rem;
}

.plan-portfolios {
  font-size: 0.875rem;
  color: var(--q-dark-text-secondary);
  font-weight: 500;
}

.card-features {
  flex: 1;
  margin-bottom: 2rem;
}

.feature-item {
  display: flex;
  align-items: center;
  margin-bottom: 0.75rem;
  font-size: 0.875rem;
  color: var(--q-dark-text-secondary);
}

.feature-active {
  color: var(--q-dark-text);
  font-weight: 500;
}

.card-action {
  text-align: center;
}

.action-btn {
  width: 100%;
  padding: 0.75rem 1.5rem;
  font-weight: 600;
  border-radius: 8px;
  transition: all 0.3s ease;

  &.upgrade-btn {
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 16px rgba(33, 150, 243, 0.3);
    }
  }

  &.current-btn {
    background: rgba(76, 175, 80, 0.1);
  }

  &.downgrade-btn {
    opacity: 0.6;
  }
}

.back-section {
  text-align: center;
  margin-top: 2rem;
}

.back-btn {
  font-weight: 500;
  transition: all 0.3s ease;

  &:hover {
    color: var(--q-primary);
  }
}

// Billing Toggle Styles
.billing-toggle-container {
  display: flex;
  justify-content: center;
  margin-bottom: 3rem;
}

.billing-toggle {
  min-width: 300px;
}

// Feature Comparison Styles
.comparison-container {
  max-width: 1200px;
  margin: 0 auto 3rem;
}

.comparison-accordion {
  background: var(--q-dark-surface);
  border: 1px solid var(--q-dark-border);
  border-radius: 16px;
  margin-bottom: 1rem;
}

.comparison-card {
  background: var(--q-dark-surface);
}

.comparison-table-wrapper {
  overflow-x: auto;
}

.comparison-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  background: var(--q-dark-surface);
  border-radius: 12px;
  overflow: hidden;
}

.feature-header {
  background: var(--bg-card-soft, #334155);
  color: var(--q-dark-text);
  font-weight: 700;
  padding: 1rem;
  text-align: left;
  font-size: 0.875rem;
  border-bottom: 2px solid var(--q-dark-border);
}

.plan-header {
  background: var(--bg-card, #1e293b);
  color: var(--q-dark-text);
  font-weight: 600;
  padding: 1rem;
  text-align: center;
  min-width: 120px;
  position: relative;

  &.starter-header {
    border-left: 4px solid #6b7280;
  }

  &.professional-header {
    border-left: 4px solid var(--q-primary);
  }

  &.enterprise-header {
    border-left: 4px solid var(--q-secondary);
  }

  &.ultra-header {
    border-left: 4px solid #9333ea;
    background: linear-gradient(135deg, var(--bg-card), rgba(147, 51, 234, 0.1));
  }
}

.plan-header-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.plan-name {
  font-weight: 700;
  font-size: 1rem;
}

.plan-price {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--q-dark-text-secondary);
}

.popular-badge-table {
  font-size: 0.625rem;
  font-weight: 700;
  padding: 0.125rem 0.5rem;
}

.ultra-badge-table {
  font-size: 0.625rem;
  font-weight: 700;
  padding: 0.125rem 0.5rem;
  background: #9333ea !important;
}

.feature-cell {
  background: var(--bg-card-soft, #334155);
  color: var(--q-dark-text);
  font-weight: 600;
  padding: 1rem;
  font-size: 0.875rem;
  border-bottom: 1px solid var(--q-dark-border);
}

.value-cell {
  background: var(--bg-card, #1e293b);
  color: var(--q-dark-text);
  padding: 1rem;
  text-align: center;
  font-size: 0.875rem;
  border-bottom: 1px solid var(--q-dark-border);

  &.ultra-cell {
    background: linear-gradient(135deg, var(--bg-card), rgba(147, 51, 234, 0.05));
    color: #9333ea;
    font-weight: 700;
  }
}

.no-feature {
  color: var(--q-dark-text-secondary);
  font-weight: 500;
}

// Responsive Design
@media (max-width: 768px) {
  .upgrade-page {
    padding: 1rem;
  }
  
  .page-title {
    font-size: 2rem;
  }
  
  .pricing-grid {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
  
  .pricing-card {
    padding: 1.5rem;
  }
  
  .price-amount {
    font-size: 2.5rem;
  }
}

@media (max-width: 480px) {
  .upgrade-page {
    padding: 0.75rem;
  }
  
  .page-title {
    font-size: 1.75rem;
  }
  
  .pricing-card {
    padding: 1rem;
  }
  
  .price-amount {
    font-size: 2rem;
  }
}
</style>
