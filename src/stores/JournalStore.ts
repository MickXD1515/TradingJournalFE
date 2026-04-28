import { defineStore } from 'pinia';
import { api } from 'boot/axios';
import { usePortfolioStore } from './PortfolioStore';

export interface Trade {
  id: number;
  pair: string;
  trade_type: 'BUY' | 'SELL' | 'DEPOSIT' | 'WITHDRAW';
  result_status: 'WIN' | 'LOSS';
  pnl: number;
  strategy: string | null;
  trend: string | null;
  emotion: string | null;
  entry_reason: string | null;
  date: string;
  amount?: number;
  total_amount?: number;
  portfolio_id?: number;
}

// ✅ เพิ่ม Interface เพื่อรองรับข้อมูลจาก Backend ที่อาจส่งฟิลด์วันที่มาคนละชื่อ
interface BackendTrade extends Omit<Trade, 'date'> {
  date?: string;
  createdAt?: string;
  created_at?: string;
  trade_date?: string;
}

export const useJournalStore = defineStore('journal', {
  state: () => ({
    trades: [] as Trade[],
    currentLoadedPortId: null as number | null,
    summary: {
      'Initial ($)': 0,
      'Current ($)': 0,
      'PnL ($)': 0,
      'Growth (%)': 0,
    },
  }),

  actions: {
    getHeaders() {
      const token = localStorage.getItem('access_token');
      return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
    },

    async loadDataForPortfolio(portId: number, initial: number, current: number) {
      if (this.currentLoadedPortId === portId) return;

      this.currentLoadedPortId = portId;
      this.trades = [];

      this.summary['Initial ($)'] = Number(initial);
      this.summary['Current ($)'] = Number(current);
      this.summary['PnL ($)'] = Number(current) - Number(initial);

      try {
        const response = await api.get(`/trades/portfolio/${portId}`);
        const data: BackendTrade[] = response.data;

        const formattedData: Trade[] = data.map(
          (t: BackendTrade) =>
            ({
              ...t,
              date:
                t.date || t.createdAt || t.created_at || t.trade_date || new Date().toISOString(),
            }) as Trade,
        );

        this.trades = formattedData.sort(
          (a: Trade, b: Trade) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        );
      } catch (error) {
        console.error('Error loading trades:', error);
      }

      this.forceUpdateSummary();
    },

    async addTrade(tradeData: Omit<Trade, 'id'>) {
      if (!this.currentLoadedPortId) return;

      try {
        const payload = {
          ...tradeData,
          date: tradeData.date || new Date().toISOString(),
        };

        const response = await api.post(`/trades/portfolio/${this.currentLoadedPortId}`, payload);
        const newTrade: BackendTrade = response.data;

        this.trades.unshift({
          ...payload,
          ...newTrade,
          date: newTrade.date || newTrade.createdAt || newTrade.created_at || payload.date,
        } as Trade);

        this.summary['PnL ($)'] += Number(payload.pnl);
        this.summary['Current ($)'] += Number(payload.pnl);

        const portStore = usePortfolioStore();
        const port = portStore.activePortfolio;

        if (port) {
          const newCurrent = Number(port.current_balance) + Number(payload.pnl);

          await api.put(`/portfolios/${this.currentLoadedPortId}`, {
            current_balance: newCurrent,
          });
          port.current_balance = newCurrent;
        }

        this.forceUpdateSummary();
      } catch (error) {
        console.error('Error adding trade:', error);
      }
    },

    async addMoney(type: 'DEPOSIT' | 'WITHDRAW', amount: number) {
      if (!this.currentLoadedPortId) return;
      const numAmount = Number(amount);
      const portStore = usePortfolioStore();
      const port = portStore.activePortfolio;
      if (!port) return;

      const pnlValue = type === 'DEPOSIT' ? numAmount : -numAmount;

      const tradeData = {
        pair: type === 'DEPOSIT' ? 'Deposit' : 'Withdraw',
        trade_type: type,
        result_status: 'WIN' as const,
        pnl: pnlValue,
        strategy: 'FUNDING',
        trend: null,
        emotion: null,
        entry_reason: 'Balance Adjustment',
        date: new Date().toISOString(),
      };

      try {
        const tradeRes = await api.post(`/trades/portfolio/${this.currentLoadedPortId}`, tradeData);
        const newTrade: BackendTrade = tradeRes.data;

        this.trades.unshift({
          ...tradeData,
          ...newTrade,
          date: newTrade.date || newTrade.createdAt || newTrade.created_at || tradeData.date,
        } as Trade);

        const newInitial = Number(port.initial_balance) + pnlValue;
        const newCurrent = Number(port.current_balance) + pnlValue;

        await api.put(`/portfolios/${this.currentLoadedPortId}`, {
          initial_balance: newInitial,
          current_balance: newCurrent,
        });

        this.summary['Initial ($)'] = newInitial;
        this.summary['Current ($)'] = newCurrent;
        port.initial_balance = newInitial;
        port.current_balance = newCurrent;
        this.forceUpdateSummary();
      } catch (error) {
        console.error('Error processing transaction:', error);
      }
    },

    async removeTrade(id: number) {
      const index = this.trades.findIndex((t) => t.id === id);
      if (index === -1) return;

      const trade = this.trades[index];
      if (!trade) return;

      try {
        await api.delete(`/trades/${id}`);

        this.trades.splice(index, 1);

        const pnlAmount = Number(trade.pnl);
        const portStore = usePortfolioStore();
        const port = portStore.activePortfolio;

        if (port) {
          let newInitial = Number(port.initial_balance);
          let newCurrent = Number(port.current_balance);

          if (trade.trade_type === 'DEPOSIT' || trade.trade_type === 'WITHDRAW') {
            newInitial -= pnlAmount;
            newCurrent -= pnlAmount;
          } else {
            newCurrent -= pnlAmount;
            this.summary['PnL ($)'] -= pnlAmount;
          }

          await api.put(`/portfolios/${port.id}`, {
            initial_balance: newInitial,
            current_balance: newCurrent,
          });

          port.initial_balance = newInitial;
          port.current_balance = newCurrent;
          this.summary['Initial ($)'] = newInitial;
          this.summary['Current ($)'] = newCurrent;
        }

        this.forceUpdateSummary();
      } catch (error) {
        console.error('Error deleting trade:', error);
      }
    },

    forceUpdateSummary() {
      let growth = 0;
      const initial = Number(this.summary['Initial ($)']);
      const current = Number(this.summary['Current ($)']);

      if (initial > 0) {
        growth = Number((((current - initial) / initial) * 100).toFixed(2));
      }

      this.summary = {
        'Initial ($)': initial,
        'Current ($)': current,
        'PnL ($)': current - initial,
        'Growth (%)': growth,
      };
    },
  },
});
