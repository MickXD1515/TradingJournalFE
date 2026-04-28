<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useAuthStore } from 'stores/AuthStore';
import { useLanguageStore } from 'stores/LanguageStore';
import { api } from 'src/boot/axios';

const $q = useQuasar();
const router = useRouter();
const authStore = useAuthStore();
const languageStore = useLanguageStore();

// ==============================
// Interfaces
// ==============================
interface Lesson {
  id: string;
  title: string;
  description: string;
  duration: string;
  difficulty: 'Basic' | 'Intermediate' | 'Advanced';
}

interface Level {
  id: string;
  name: string;
  nameTh: string;
  requiredTier: string;
  lessons: Lesson[];
  icon: string;
  color: string;
}

// ==============================
// Mock Curriculum Data
// ==============================
const curriculum: Level[] = [
  {
    id: 'basic',
    name: 'Basic',
    nameTh: 'พื้นฐาน',
    requiredTier: 'PACK_159',
    icon: 'school',
    color: 'primary',
    lessons: [
      {
        id: 'what-is-stock',
        title: 'What is a Stock?',
        description: 'Learn the fundamentals of stocks, what they represent, and how they work in the market.',
        duration: '15 min',
        difficulty: 'Basic'
      },
      {
        id: 'candlestick-101',
        title: 'Candlestick 101',
        description: 'Master the art of reading candlestick charts and understanding price action.',
        duration: '20 min',
        difficulty: 'Basic'
      },
      {
        id: 'market-basics',
        title: 'Market Basics',
        description: 'Understand market participants, order types, and basic trading mechanics.',
        duration: '25 min',
        difficulty: 'Basic'
      },
      {
        id: 'risk-intro',
        title: 'Risk Introduction',
        description: 'Learn about different types of risk and how to think about risk management.',
        duration: '18 min',
        difficulty: 'Basic'
      }
    ]
  },
  {
    id: 'intermediate',
    name: 'Intermediate',
    nameTh: 'ระดับกลาง',
    requiredTier: 'PACK_279',
    icon: 'trending_up',
    color: 'warning',
    lessons: [
      {
        id: 'moving-averages',
        title: 'Moving Averages',
        description: 'Master moving averages, one of the most important technical indicators.',
        duration: '30 min',
        difficulty: 'Intermediate'
      },
      {
        id: 'risk-management',
        title: 'Risk Management',
        description: 'Advanced risk management techniques including position sizing and stop losses.',
        duration: '35 min',
        difficulty: 'Intermediate'
      },
      {
        id: 'support-resistance',
        title: 'Support & Resistance',
        description: 'Identify key price levels and understand market psychology.',
        duration: '28 min',
        difficulty: 'Intermediate'
      },
      {
        id: 'chart-patterns',
        title: 'Chart Patterns',
        description: 'Recognize common chart patterns like head and shoulders, triangles.',
        duration: '40 min',
        difficulty: 'Intermediate'
      }
    ]
  },
  {
    id: 'advanced',
    name: 'Advanced',
    nameTh: 'ขั้นสูง',
    requiredTier: 'PACK_399',
    icon: 'workspace_premium',
    color: 'deep-orange',
    lessons: [
      {
        id: 'elliott-wave',
        title: 'Elliott Wave Theory',
        description: 'Understand complex wave patterns and Fibonacci relationships.',
        duration: '45 min',
        difficulty: 'Advanced'
      },
      {
        id: 'options-trading',
        title: 'Options Trading',
        description: 'Learn options strategies, Greeks, and advanced derivatives concepts.',
        duration: '60 min',
        difficulty: 'Advanced'
      },
      {
        id: 'algorithmic-trading',
        title: 'Algorithmic Trading',
        description: 'Introduction to automated trading strategies and backtesting.',
        duration: '50 min',
        difficulty: 'Advanced'
      },
      {
        id: 'portfolio-management',
        title: 'Portfolio Management',
        description: 'Advanced portfolio optimization and correlation analysis.',
        duration: '35 min',
        difficulty: 'Advanced'
      }
    ]
  }
];

// ==============================
// State
// ==============================
const completedLessons = ref<Set<string>>(new Set());

// ==============================
// Access Control Logic
// ==============================
const hasAccessToLevel = (level: Level): boolean => {
  const userTier = authStore.user?.subscription_tier;
  
  if (!userTier) return false;
  
  switch (level.requiredTier) {
    case 'PACK_159':
      return userTier === 'PACK_159' || userTier === 'PACK_279' || userTier === 'PACK_399';
    case 'PACK_279':
      return userTier === 'PACK_279' || userTier === 'PACK_399';
    case 'PACK_399':
      return userTier === 'PACK_399';
    default:
      return false;
  }
};

// ==============================
// Progress Tracking
// ==============================
const fetchUserProgress = async () => {
  try {
    // Try API first
    const response = await api.get('/classroom/progress');
    if (response.data && response.data.success && response.data.data.length > 0) {
      completedLessons.value = new Set(response.data.data);
      localStorage.setItem('trading_academy_progress', JSON.stringify(Array.from(completedLessons.value)));
      return;
    }
  } catch (error) {
    console.warn('API progress fetch failed, falling back to local storage', error);
  }

  // Fallback to local storage
  const localProgress = localStorage.getItem('trading_academy_progress');
  if (localProgress) {
    try {
      completedLessons.value = new Set(JSON.parse(localProgress));
    } catch (e) {
      console.error('Failed to parse local progress', e);
    }
  }
};

const toggleLessonProgress = async (lessonId: string) => {
  // Optimistically update local state & storage
  if (completedLessons.value.has(lessonId)) {
    completedLessons.value.delete(lessonId);
  } else {
    completedLessons.value.add(lessonId);
  }
  localStorage.setItem('trading_academy_progress', JSON.stringify(Array.from(completedLessons.value)));

  try {
    // Attempt API sync
    await api.post('/classroom/toggle', {
      lessonId,
      completed: completedLessons.value.has(lessonId)
    });
  } catch (error) {
    console.error('Error syncing lesson progress to server:', error);
    // We keep the optimistic update locally even if server fails
  }
};

// ==============================
// Computed Properties
// ==============================
const levelProgress = (level: Level): number => {
  const levelLessons = level.lessons;
  const completedCount = levelLessons.filter(lesson => completedLessons.value.has(lesson.id)).length;
  return Math.round((completedCount / levelLessons.length) * 100);
};

const overallProgress = computed(() => {
  const totalLessons = curriculum.reduce((sum, level) => sum + level.lessons.length, 0);
  const completedCount = Array.from(completedLessons.value).length;
  return Math.round((completedCount / totalLessons) * 100);
});

// ==============================
// Lifecycle
// ==============================
onMounted(() => {
  void fetchUserProgress();
});

// ==============================
// Template
// ==============================
</script>

<template>
  <q-page class="academy-page q-pa-md q-pa-sm-md">
    <!-- Header -->
    <div class="academy-header q-mb-xl">
      <div class="text-center">
        <h1 class="text-h4 text-weight-bolder text-main q-mb-md">
          {{ languageStore.isThai ? 'Trading Academy' : 'Trading Academy' }}
        </h1>
        <p class="text-subtitle1 text-muted q-mb-lg">
          {{ languageStore.isThai ? 'พัฒนาทักษะการเทรด' : 'Master trading with structured learning paths and progress tracking' }}
        </p>
      </div>
      
      <!-- Overall Progress -->
      <div class="overall-progress-card q-mb-xl">
        <q-card class="dashboard-card" :dark="$q.dark.isActive">
          <q-card-section :dark="$q.dark.isActive">
            <div class="row items-center q-mb-md">
              <div class="col">
                <div class="text-subtitle2 text-weight-bold text-main flex items-center q-mb-sm">
                  <q-icon name="emoji_events" color="primary" size="sm" class="q-mr-sm" :dark="$q.dark.isActive" />
                  {{ languageStore.isThai ? 'ความคืบหน้าทั้วหมด' : 'Overall Progress' }}
                </div>
                <div class="text-h3 text-weight-bolder text-primary">
                  {{ overallProgress }}%
                </div>
              </div>
              <div class="col-auto">
                <q-linear-progress
                  rounded
                  size="12px"
                  :dark="$q.dark.isActive"
                  :value="overallProgress / 100"
                  class="gradient-progress"
                  track-color="var(--border-color)"
                />
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Level Sections -->
    <div class="levels-grid">
      <div
        v-for="level in curriculum"
        :key="level.id"
        class="level-card"
        :class="{
          'locked-out': !hasAccessToLevel(level),
          'has-access': hasAccessToLevel(level)
        }"
      >
        <q-card class="dashboard-card level-card-inner h-full" :dark="$q.dark.isActive">
          <!-- Level Header -->
          <q-card-section class="level-header" :dark="$q.dark.isActive">
            <div class="row items-center justify-between">
              <div class="flex items-center">
                <div
                  class="level-icon"
                  :class="`bg-${level.color} text-white`"
                >
                  <q-icon :name="level.icon" size="24px" :dark="$q.dark.isActive" />
                </div>
                <div>
                  <div class="text-h6 text-weight-bolder text-main">
                    {{ level.nameTh }} / {{ level.name }}
                  </div>
                  <div class="text-caption text-muted">
                    {{ level.lessons.length }} {{ languageStore.isThai ? 'บทเรียน' : 'lessons' }}
                  </div>
                </div>
              </div>
              
              <!-- Lock Icon for locked levels -->
              <div v-if="!hasAccessToLevel(level)" class="lock-overlay">
                <q-icon name="lock" color="negative" size="20px" :dark="$q.dark.isActive" />
              </div>
            </div>
          </q-card-section>

          <!-- Level Content -->
          <q-card-section class="level-content" :dark="$q.dark.isActive">
            <!-- Access Granted -->
            <div v-if="hasAccessToLevel(level)">
              <!-- Progress Bar -->
              <div class="level-progress q-mb-md">
                <div class="row items-center q-mb-sm">
                  <div class="col">
                    <div class="text-caption text-muted">
                      {{ languageStore.isThai ? 'ความคืบหน้า' : 'Progress' }}
                    </div>
                  </div>
                  <div class="col-auto text-caption text-weight-bold text-main">
                    {{ levelProgress(level) }}%
                  </div>
                </div>
                <q-linear-progress
                  rounded
                  size="8px"
                  :dark="$q.dark.isActive"
                  :value="levelProgress(level) / 100"
                  :color="level.color"
                  track-color="var(--border-color)"
                />
              </div>

              <!-- Lessons List -->
              <div class="lessons-list">
                <div
                  v-for="lesson in level.lessons"
                  :key="lesson.id"
                  class="lesson-item"
                  :class="{ 'completed': completedLessons.has(lesson.id) }"
                >
                  <div class="row items-center">
                    <div class="col">
                      <div class="lesson-info">
                        <div class="text-subtitle2 text-weight-bold text-main">
                          {{ lesson.title }}
                        </div>
                        <div class="text-caption text-muted q-mt-xs">
                          {{ lesson.duration }} • {{ lesson.difficulty }}
                        </div>
                      </div>
                    </div>
                    <div class="col-auto">
                      <q-checkbox
                        :model-value="completedLessons.has(lesson.id)"
                        @update:model-value="() => toggleLessonProgress(lesson.id)"
                        :color="level.color"
                        :dark="$q.dark.isActive"
                        size="sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Access Denied -->
            <div v-else class="locked-content">
              <div class="paywall-overlay">
                <div class="paywall-content text-center">
                  <div class="lock-icon-container">
                    <q-icon name="lock" color="negative" size="64px" class="lock-icon" :dark="$q.dark.isActive" />
                    <div class="lock-glow"></div>
                  </div>
                  <div class="text-h6 text-weight-bold text-main q-mb-md">
                    {{ languageStore.isThai ? 'ระดับกลาง' : 'Premium Content' }}
                  </div>
                  <p class="text-body2 text-muted q-mb-lg">
                    {{ languageStore.isThai ? 'จำเป็นต้องการสมัครสมาชิก PACK_' : 'Requires PACK_' }}{{ level.requiredTier }}
                    {{ languageStore.isThai ? ' หรือสูงกว่า' : ' or higher subscription' }}
                  </p>
                  <q-btn
                    color="primary"
                    icon="upgrade"
                    :label="languageStore.isThai ? 'อัปเกรด' : 'Upgrade to Unlock'"
                    :dark="$q.dark.isActive"
                    @click="router.push('/Upgrade')"
                    class="upgrade-btn premium-upgrade-btn"
                  />
                </div>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<style scoped>
/* ==========================================================
   1. CSS Variables for Light & Dark Mode
========================================================== */
.academy-page {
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

:global(.body--dark) .academy-page, :global(.dark) .academy-page {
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
   3. Header & Progress
========================================================== */
.academy-header {
  text-align: center;
  max-width: 800px;
  margin: 0 auto;
}

.overall-progress-card {
  max-width: 600px;
  margin: 0 auto;
}

/* ==========================================================
   4. Levels Grid
========================================================== */
.levels-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: 24px;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px;
  align-items: stretch;
}

.level-card {
  transition: all 0.3s ease;
}

.level-card:hover {
  transform: translateY(-4px);
}

.locked-out {
  opacity: 0.7;
  filter: blur(2px);
  position: relative;
}

.locked-out .level-card-inner {
  position: relative;
}

.locked-out::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.1);
  border-radius: 16px;
  z-index: 1;
}

/* Paywall Overlay Styles */
.paywall-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.95), rgba(51, 65, 85, 0.9));
  backdrop-filter: blur(12px);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  border: 2px solid rgba(239, 68, 68, 0.3);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 20px 40px rgba(0, 0, 0, 0.3);
}

.paywall-content {
  padding: 2rem;
  text-align: center;
}

.lock-icon-container {
  position: relative;
  margin-bottom: 1.5rem;
}

.lock-icon {
  position: relative;
  z-index: 2;
  filter: drop-shadow(0 0 30px rgba(239, 68, 68, 0.8)) drop-shadow(0 0 60px rgba(239, 68, 68, 0.4));
  color: #ef4444 !important;
}

.lock-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100px;
  height: 100px;
  background: radial-gradient(circle, rgba(239, 68, 68, 0.6), rgba(239, 68, 68, 0.2), transparent 70%);
  border-radius: 50%;
  animation: pulse-glow 2s ease-in-out infinite;
  box-shadow: 0 0 40px rgba(239, 68, 68, 0.4);
}

.premium-upgrade-btn {
  background: linear-gradient(135deg, var(--q-color-primary), var(--q-color-warning)) !important;
  border-radius: 12px !important;
  padding: 12px 24px !important;
  font-weight: 700 !important;
  box-shadow: 0 4px 20px rgba(79, 70, 229, 0.3) !important;
  transition: all 0.3s ease !important;
}

.premium-upgrade-btn:hover {
  transform: translateY(-2px) !important;
  box-shadow: 0 8px 30px rgba(79, 70, 229, 0.4) !important;
}

@keyframes pulse-glow {
  0%, 100% { opacity: 0.5; transform: translate(-50%, -50%) scale(1); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
}

.level-card-inner {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.level-header {
  padding: 20px 20px 16px;
  border-bottom: 1px solid var(--border-color);
  position: relative;
}

.level-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
}

.bg-primary {
  background-color: var(--q-color-primary);
}

.bg-warning {
  background-color: var(--q-color-warning);
}

.bg-deep-orange {
  background-color: var(--q-color-deep-orange);
}

.bg-white {
  background-color: white;
}

.lock-overlay {
  position: absolute;
  top: 20px;
  right: 20px;
}

.level-content {
  flex: 1;
  padding: 20px;
  flex-grow: 1;
}

.level-progress {
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-color);
}

.lessons-list {
  max-height: 300px;
  overflow-y: auto;
}

.lesson-item {
  padding: 12px 0;
  border-bottom: 1px solid var(--border-color);
  transition: background-color 0.2s ease;
}

.lesson-item:hover {
  background-color: var(--bg-card-soft);
}

.lesson-item:last-child {
  border-bottom: none;
}

.lesson-info {
  flex: 1;
}

.locked-content {
  min-height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.upgrade-btn {
  margin-top: 16px;
}

/* ==========================================================
   5. Progress Bar
========================================================== */
.gradient-progress :deep(.q-linear-progress__model) {
  background: linear-gradient(90deg, var(--q-color-primary) 0%, var(--q-color-warning) 50%, var(--q-color-deep-orange) 100%) !important;
  border-radius: 12px;
}

.gradient-progress :deep(.q-linear-progress__track) {
  opacity: 1;
  background-color: var(--border-color) !important;
  border-radius: 12px;
}

/* ==========================================================
   6. Cards & Structure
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
   7. Responsive
========================================================== */
@media (max-width: 768px) {
  .levels-grid {
    grid-template-columns: 1fr;
    padding: 0 16px;
    gap: 16px;
  }
  
  .academy-header {
    padding: 0 16px;
  }
  
  .overall-progress-card {
    max-width: 100%;
  }
}
</style>
