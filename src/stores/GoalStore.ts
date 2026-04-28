import { defineStore } from 'pinia';
import { api } from 'boot/axios';
import { useJournalStore } from './JournalStore';

export interface DailyPlanItem {
  day: number;
  dateStr: string;
  target: number;
  actual: number;
  shortfall: number;
  status: 'success' | 'missed' | 'pending';
  isFuture: boolean;
}

export interface GoalState {
  monthlyPlan: {
    currentYear: number;
    currentMonth: number;
    monthName: string;
    targetProfit: number;
    totalAchieved: number;
    progressPercent: number;
    remainingTarget: number;
    dailyPlan: DailyPlanItem[];
  };
}

// ✅ ฟังก์ชันช่วยดึงวันที่ ไม่ว่า Backend จะส่งคอลัมน์ชื่ออะไรมา
const getTradeDate = (t: { date?: string; trade_date?: string; created_at?: string }) => {
  return new Date(t.date || t.trade_date || t.created_at || new Date());
};

export const useGoalStore = defineStore('goal', {
  state: (): GoalState => {
    const today = new Date();
    return {
      monthlyPlan: {
        currentYear: today.getFullYear(),
        currentMonth: today.getMonth() + 1,
        monthName: today.toLocaleString('default', { month: 'short' }),
        targetProfit: 0,
        totalAchieved: 0,
        progressPercent: 0,
        remainingTarget: 0,
        dailyPlan: [],
      },
    };
  },

  actions: {
    async loadGoalByMonth(portId: number, year: number, month: number) {
      const journalStore = useJournalStore();

      this.monthlyPlan.currentYear = year;
      this.monthlyPlan.currentMonth = month;
      const dateObj = new Date(year, month - 1, 1);
      this.monthlyPlan.monthName = dateObj.toLocaleString('en-US', { month: 'short' });

      try {
        // ✅ 1. ยิงดึง Target จาก Database ของเดือนนั้นๆ
        const response = await api.get(`/goals/portfolio/${portId}?year=${year}&month=${month}`);
        const target_pnl = response.data;
        this.monthlyPlan.targetProfit = Number(target_pnl);

        // ✅ 2. คำนวณ Actual Daily PnL จาก JournalStore
        const actualDailyPnl: Record<string, number> = {};
        journalStore.trades.forEach((trade) => {
          // ⚠️ ตัดฝาก/ถอนออก จะได้นับแค่ผลงานการเทรดจริงๆ (BUY/SELL)
          if (trade.trade_type === 'DEPOSIT' || trade.trade_type === 'WITHDRAW') return;

          const tradeDate = getTradeDate(trade); // ✅ ใช้วิธีดึงวันที่แบบใหม่
          if (tradeDate.getFullYear() === year && tradeDate.getMonth() + 1 === month) {
            // ป้องกัน Timezone เพี้ยนตอนตัด string
            const k = `${tradeDate.getFullYear()}-${String(tradeDate.getMonth() + 1).padStart(2, '0')}-${String(tradeDate.getDate()).padStart(2, '0')}`;

            if (!actualDailyPnl[k]) actualDailyPnl[k] = 0;
            actualDailyPnl[k] += Number(trade.pnl); // ✅ บังคับเป็น Number ป้องกันตัวเลขเบิ้ล
          }
        });

        // ✅ 3. สร้างแผนการเทรดรายวัน
        this.generateDailyPlan(year, month, this.monthlyPlan.targetProfit, actualDailyPnl);
      } catch (error) {
        console.error('Failed to load goal:', error);
      }
    },

    async setTargetPnL(portId: number, year: number, month: number, target: number) {
      this.monthlyPlan.targetProfit = Number(target); // อัปเดต UI ทันทีไม่ต้องรอ

      try {
        // ✅ Save Target ลง Database
        await api.post(`/goals/portfolio/${portId}`, { year, month, target: Number(target) });

        // โหลดข้อมูลใหม่เพื่อความชัวร์
        await this.loadGoalByMonth(portId, year, month);
      } catch (error) {
        console.error('Failed to set goal:', error);
      }
    },

    generateDailyPlan(
      year: number,
      month: number,
      target: number,
      actualDailyPnl: Record<string, number>,
    ) {
      const daysInMonth = new Date(year, month, 0).getDate();
      const dailyTarget = target > 0 ? target / daysInMonth : 0;
      let totalAchieved = 0;
      const plan: DailyPlanItem[] = [];
      const today = new Date();
      const cy = today.getFullYear();
      const cm = today.getMonth() + 1;
      const cd = today.getDate();

      for (let day = 1; day <= daysInMonth; day++) {
        const dayStr = day.toString().padStart(2, '0');
        const dateStr = `${dayStr} ${this.monthlyPlan.monthName}`;
        const monthStr = month.toString().padStart(2, '0');
        const key = `${year}-${monthStr}-${dayStr}`;

        const actual = actualDailyPnl[key] || 0;
        totalAchieved += actual;

        let isFuture = false;
        if (year > cy) isFuture = true;
        else if (year === cy && month > cm) isFuture = true;
        else if (year === cy && month === cm && day > cd) isFuture = true;

        const shortfall = actual - dailyTarget;
        let status: 'success' | 'missed' | 'pending' = 'pending';

        if (!isFuture) {
          status = actual >= dailyTarget ? 'success' : 'missed';
        }

        plan.push({ day, dateStr, target: dailyTarget, actual, shortfall, status, isFuture });
      }

      this.monthlyPlan.dailyPlan = plan;
      this.monthlyPlan.totalAchieved = totalAchieved;
      this.monthlyPlan.remainingTarget = Math.max(0, target - totalAchieved);

      if (target > 0) {
        const percent = (totalAchieved / target) * 100;
        this.monthlyPlan.progressPercent = Math.min(100, Math.max(0, percent));
      } else {
        this.monthlyPlan.progressPercent = 0;
      }
    },
  },
});
