import { defineStore } from 'pinia';
import { useJournalStore, type Trade } from './JournalStore';
import { usePortfolioStore } from './PortfolioStore';

const getTradeDate = (t: { date?: string; trade_date?: string; created_at?: string }) => {
  return new Date(t.date || t.trade_date || t.created_at || new Date());
};

export const useAnalyticsStore = defineStore('analytics', {
  state: () => ({
    chartFilter: '1M' as '1M' | '3M' | '6M' | '9M' | '1Y',
    selectedMonth: new Date().getMonth(),
    selectedYear: new Date().getFullYear(),
  }),

  getters: {
    // 1. ดึงข้อมูลแบบนี้แทน เพื่อให้ Vue เรียกใช้ได้โดยตรง
    actualTrades(): Trade[] {
      const journalStore = useJournalStore();
      return journalStore.trades.filter((t) => t.trade_type === 'BUY' || t.trade_type === 'SELL');
    },

    // 2. Summary
    monthlySummary(state): { totalTrades: number; winRate: number; wins: number; losses: number } {
      const journalStore = useJournalStore();
      // ✅ ดึงจาก JournalStore ตรงๆ ไม่ใช้ this.actualTrades
      const trades = journalStore.trades.filter(
        (t) => t.trade_type === 'BUY' || t.trade_type === 'SELL',
      );

      const tradesInMonth = trades.filter((t: Trade) => {
        const d = getTradeDate(t);
        return d.getMonth() === state.selectedMonth && d.getFullYear() === state.selectedYear;
      });

      const totalTrades = tradesInMonth.length;
      const wins = tradesInMonth.filter((t: Trade) => t.result_status === 'WIN').length;
      const losses = tradesInMonth.filter((t: Trade) => t.result_status === 'LOSS').length;

      const winRate = totalTrades > 0 ? Number(((wins / totalTrades) * 100).toFixed(1)) : 0;

      return { totalTrades, winRate, wins, losses };
    },

    // 3. Daily PnL
    dailyPnL(): Record<string, number> {
      const journalStore = useJournalStore();
      // ✅ ดึงจาก JournalStore ตรงๆ ไม่ใช้ this.actualTrades
      const trades = journalStore.trades.filter(
        (t) => t.trade_type === 'BUY' || t.trade_type === 'SELL',
      );
      const daily: Record<string, number> = {};

      trades.forEach((trade: Trade) => {
        const dateObj = getTradeDate(trade);
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;

        if (!daily[dateStr]) daily[dateStr] = 0;
        daily[dateStr] += Number(trade.pnl);
      });

      return daily;
    },

    // 4. Chart Data
    chartData(state): { series: { name: string; data: number[] }[]; categories: string[] } {
      const journalStore = useJournalStore();
      const portStore = usePortfolioStore();

      const allHistory = [...journalStore.trades].sort(
        (a, b) => getTradeDate(a).getTime() - getTradeDate(b).getTime(),
      );

      const today = new Date();
      const startDate = new Date();
      if (state.chartFilter === '1M') startDate.setMonth(today.getMonth() - 1);
      else if (state.chartFilter === '3M') startDate.setMonth(today.getMonth() - 3);
      else if (state.chartFilter === '6M') startDate.setMonth(today.getMonth() - 6);
      else if (state.chartFilter === '9M') startDate.setMonth(today.getMonth() - 9);
      else if (state.chartFilter === '1Y') startDate.setFullYear(today.getFullYear() - 1);

      const baseInitial = portStore.activePortfolio
        ? Number(portStore.activePortfolio.initial_balance)
        : 0;
      const hasInitialDeposit = allHistory.some((t) => t.trade_type === 'DEPOSIT');
      let startingBalance = hasInitialDeposit ? 0 : baseInitial;

      const pastTrades = allHistory.filter((t: Trade) => getTradeDate(t) < startDate);
      pastTrades.forEach((t: Trade) => {
        startingBalance += Number(t.pnl);
      });

      const graphTrades = allHistory.filter((t: Trade) => getTradeDate(t) >= startDate);
      const categories: string[] = ['Start'];
      const data: number[] = [Number(startingBalance.toFixed(2))];

      let runningBalance = startingBalance;

      graphTrades.forEach((trade: Trade) => {
        runningBalance += Number(trade.pnl);
        const shortDate = getTradeDate(trade).toLocaleDateString('en-US', {
          day: '2-digit',
          month: 'short',
        });

        categories.push(shortDate);
        data.push(Number(runningBalance.toFixed(2)));
      });

      return {
        series: [{ name: 'Balance ($)', data }],
        categories,
      };
    },
  },

  actions: {
    setChartFilter(filter: '1M' | '3M' | '6M' | '9M' | '1Y') {
      this.chartFilter = filter;
    },
    setCalendarMonth(month: number, year: number) {
      this.selectedMonth = month;
      this.selectedYear = year;
    },
  },
});
