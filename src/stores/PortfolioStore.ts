import { defineStore } from 'pinia';
import { api } from 'boot/axios';
import { isAxiosError } from 'axios';
import { useJournalStore } from './JournalStore';

export interface Portfolio {
  id: number;
  name: string;
  initial_balance: number;
  current_balance: number;
  created_at: string;
}

export const usePortfolioStore = defineStore('portfolio', {
  state: () => ({
    portfolios: [] as Portfolio[],
    activePortId: null as number | null,
    hasLoadedData: false,
  }),

  getters: {
    activePortfolio: (state) => {
      return state.portfolios.find((p) => p.id === state.activePortId);
    },
  },

  actions: {
    // 1. โหลดพอร์ตทั้งหมดจาก DB
    async loadPortfolios() {
      try {
        const response = await api.get('/portfolios');
        this.portfolios = response.data;
        this.hasLoadedData = true;

        // ถ้ายังไม่ได้เลือกพอร์ต และมีพอร์ตอยู่ ให้เลือกพอร์ตแรกอัตโนมัติ
        if (!this.activePortId && this.portfolios.length > 0) {
          const firstPort = this.portfolios[0]; // ✅ ดึงมาเก็บในตัวแปรก่อน
          if (firstPort) {
            // ✅ เช็คชัวร์ๆ ว่าไม่ undefined
            this.selectPortfolio(firstPort.id);
          }
        }
      } catch (error: unknown) {
        console.error('Error loading portfolios:', error);
      }
    },

    // 2. สร้างพอร์ตใหม่
    async createPortfolio(name: string, initial_balance: number) {
      try {
        const response = await api.post('/portfolios', { name, initial_balance });
        const newPort = response.data;
        this.portfolios.push(newPort);

        // ถ้าเป็นพอร์ตแรกที่เพิ่งสร้าง ให้เลือกใช้งานทันที
        if (this.portfolios.length === 1) {
          this.selectPortfolio(newPort.id);
        }
      } catch (error: unknown) {
        console.error('Error creating portfolio:', error);
        
        // Handle 403 Forbidden error (portfolio limit reached)
        if (isAxiosError(error) && error.response?.status === 403) {
          const errorMessage = error.response.data?.message || 
            'Portfolio limit reached. Please upgrade your plan.';
          throw new Error(errorMessage);
        }
        
        // Re-throw other errors
        throw error;
      }
    },

    async updatePortfolio(id: number, newName: string, newInitialBalance: number) {
      try {
        const targetPort = this.portfolios.find((p) => p.id === id);
        // ✅ ป้องกัน Object undefined
        if (!targetPort) return;

        const balanceDiff = newInitialBalance - targetPort.initial_balance;
        const newCurrentBalance = Number(targetPort.current_balance) + balanceDiff;

        const response = await api.put(`/portfolios/${id}`, {
          name: newName,
          initial_balance: newInitialBalance,
          current_balance: newCurrentBalance,
        });

        const updatedPort = response.data;

        // อัปเดตข้อมูลใน State
        const index = this.portfolios.findIndex((p) => p.id === id);
        if (index !== -1) {
          this.portfolios[index] = updatedPort;
        }
      } catch (error) {
        console.error('Error updating portfolio:', error);
      }
    },

    // 4. ลบพอร์ต
    async deletePortfolio(id: number) {
      try {
        await api.delete(`/portfolios/${id}`);

        // เอาออกจาก State
        this.portfolios = this.portfolios.filter((p) => p.id !== id);

        // ถ้าพอร์ตที่โดนลบคือพอร์ตที่กำลังเปิดดูอยู่ ให้สลับไปพอร์ตอื่น
        if (this.activePortId === id) {
          const journalStore = useJournalStore();

          if (this.portfolios.length > 0) {
            // ✅ ดึงมาเก็บในตัวแปรก่อน แล้วเช็คว่ามีค่าจริง ป้องกัน undefined
            const firstPort = this.portfolios[0];
            if (firstPort) {
              this.selectPortfolio(firstPort.id);
            }
          } else {
            this.activePortId = null;
            // ล้างข้อมูลหน้า Journal ถ้าไม่มีพอร์ตเหลือเลย
            journalStore.trades = [];
            // รีเซ็ต Summary ให้เป็น 0 (ให้ตรงกับ Type ใน JournalStore ของคุณ)
            if (journalStore.summary) {
              journalStore.summary['Initial ($)'] = 0;
              journalStore.summary['Current ($)'] = 0;
              journalStore.summary['PnL ($)'] = 0;
              journalStore.summary['Growth (%)'] = 0;
            }
          }
        }
      } catch (error) {
        console.error('Error deleting portfolio:', error);
      }
    },

    // 5. เลือกพอร์ตที่กำลังใช้งาน
    selectPortfolio(id: number) {
      this.activePortId = id;

      const journalStore = useJournalStore();
      const targetPort = this.portfolios.find((p) => p.id === id);

      // ✅ แก้ไขให้เรียกใช้ฟังก์ชันที่มีอยู่จริงใน JournalStore ของคุณ
      // และเช็คว่า targetPort มีค่าก่อนส่งไป ป้องกัน undefined
      if (targetPort && journalStore.loadDataForPortfolio) {
        void journalStore.loadDataForPortfolio(
          id,
          targetPort.initial_balance,
          targetPort.current_balance,
        );
      }
    },
  },
});
