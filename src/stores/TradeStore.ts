import { defineStore } from 'pinia';
import type { Trade } from './JournalStore';

export const useTradeStore = defineStore('trade', {
  state: () => ({
    loading: false,
  }),

  actions: {
    fetchTrades(): Promise<Trade[]> {
      // อนาคต: const res = await api.get('/trade-logs')
      return Promise.resolve([
        {
          id: 1,
          pair: 'BTC/USD',
          trade_type: 'BUY',
          pnl: 50,
          result_status: 'WIN',
          strategy: 'breakout',
          trend: 'uptrend',
          emotion: 'confident',
          entry_reason: 'Support',
          date: new Date().toISOString(),
        },
        {
          id: 2,
          pair: 'ETH/USD',
          trade_type: 'SELL',
          pnl: -30,
          result_status: 'LOSS',
          strategy: 'pullback',
          trend: 'downtrend',
          emotion: 'fear',
          entry_reason: 'Resistance',
          date: new Date().toISOString(),
        },
      ]);
    },

    // เพิ่มฟังก์ชันจำลองการลบข้อมูล
    deleteTrade(id: number): Promise<boolean> {
      console.log('ทำการลบรายการที่ ID:', id);
      // อนาคต: await api.delete(`/trade-logs/${id}`)
      return Promise.resolve(true);
    },
  },
});
