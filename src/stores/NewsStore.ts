import { defineStore } from 'pinia';
import { api } from 'boot/axios';

export interface NewsItem {
  id: number;
  title: string;
  content?: string;
  source?: string;
  url?: string;
  sentiment?: 'bullish' | 'bearish' | 'neutral';
  sector?: string;
  stock_symbols: string[];
  published_at: string;
  created_at: string;
}

export interface NewsFilters {
  sector?: string;
  sentiment?: string;
  date_from?: string;
  date_to?: string;
}

export const useNewsStore = defineStore('news', {
  state: () => ({
    news: [] as NewsItem[],
    loading: false,
    filters: {
      sector: 'all',
      sentiment: 'all',
    } as NewsFilters,
    pagination: {
      page: 1,
      perPage: 20,
      total: 0,
    },
  }),

  getters: {
    filteredNews: (state) => {
      let filtered = [...state.news];

      // Filter by sector
      if (state.filters.sector && state.filters.sector !== 'all') {
        filtered = filtered.filter(item => item.sector === state.filters.sector);
      }

      // Filter by sentiment
      if (state.filters.sentiment && state.filters.sentiment !== 'all') {
        filtered = filtered.filter(item => item.sentiment === state.filters.sentiment);
      }

      return filtered;
    },

    bullishNews: (state) => {
      return state.news.filter(item => item.sentiment === 'bullish');
    },

    bearishNews: (state) => {
      return state.news.filter(item => item.sentiment === 'bearish');
    },

    newsBySector: (state) => {
      const sectorCounts: Record<string, number> = {};
      state.news.forEach(item => {
        if (item.sector) {
          sectorCounts[item.sector] = (sectorCounts[item.sector] || 0) + 1;
        }
      });
      return sectorCounts;
    },
  },

  actions: {
    async fetchNews(filters?: NewsFilters) {
      this.loading = true;
      try {
        // Update filters if provided
        if (filters) {
          this.filters = { ...this.filters, ...filters };
        }

        // Build query params
        const params = new URLSearchParams();
        if (this.filters.sector && this.filters.sector !== 'all') {
          params.append('sector', this.filters.sector);
        }
        if (this.filters.sentiment && this.filters.sentiment !== 'all') {
          params.append('sentiment', this.filters.sentiment);
        }
        params.append('page', this.pagination.page.toString());
        params.append('perPage', this.pagination.perPage.toString());

        // API call - replace with actual endpoint
        const response = await api.get(`/news?${params.toString()}`);
        
        if (response.data) {
          this.news = response.data.data || response.data;
          this.pagination.total = response.data.total || this.news.length;
        }
      } catch (error) {
        console.error('Error fetching news:', error);
        // Fallback to mock data for development
        this.news = this.getMockNews();
      } finally {
        this.loading = false;
      }
    },

    async refreshNews() {
      this.pagination.page = 1;
      await this.fetchNews();
    },

    setFilters(filters: Partial<NewsFilters>) {
      this.filters = { ...this.filters, ...filters };
      this.pagination.page = 1;
    },

    setPage(page: number) {
      this.pagination.page = page;
    },

    getMockNews(): NewsItem[] {
      const mockNews: NewsItem[] = [
        {
          id: 1,
          title: 'Tech Company A announces 25% profit increase',
          content: 'Leading technology company reported strong quarterly earnings...',
          source: 'Bloomberg',
          url: 'https://bloomberg.com/news1',
          sentiment: 'bullish',
          sector: 'Technology',
          stock_symbols: ['AAPL', 'GOOGL'],
          published_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        },
        {
          id: 2,
          title: 'Bank B stock drops after negative news',
          content: 'Major banking institution faces regulatory challenges...',
          source: 'Reuters',
          url: 'https://reuters.com/news2',
          sentiment: 'bearish',
          sector: 'Finance',
          stock_symbols: ['JPM', 'BAC'],
          published_at: new Date(Date.now() - 86400000).toISOString(),
          created_at: new Date(Date.now() - 86400000).toISOString(),
        },
        {
          id: 3,
          title: 'Pharma Company C discovers new drug',
          content: 'Breakthrough in medical research announced...',
          source: 'Reuters',
          url: 'https://reuters.com/news3',
          sentiment: 'bullish',
          sector: 'Healthcare',
          stock_symbols: ['PFE', 'JNJ'],
          published_at: new Date(Date.now() - 172800000).toISOString(),
          created_at: new Date(Date.now() - 172800000).toISOString(),
        },
        {
          id: 4,
          title: 'Energy sector faces supply challenges',
          content: 'Oil prices fluctuate due to global supply concerns...',
          source: 'Financial Times',
          url: 'https://ft.com/news4',
          sentiment: 'bearish',
          sector: 'Energy',
          stock_symbols: ['XOM', 'CVX'],
          published_at: new Date(Date.now() - 259200000).toISOString(),
          created_at: new Date(Date.now() - 259200000).toISOString(),
        },
        {
          id: 5,
          title: 'Consumer electronics sales surge',
          content: 'Holiday season drives strong retail performance...',
          source: 'CNBC',
          url: 'https://cnbc.com/news5',
          sentiment: 'bullish',
          sector: 'Consumer',
          stock_symbols: ['AMZN', 'WMT'],
          published_at: new Date(Date.now() - 345600000).toISOString(),
          created_at: new Date(Date.now() - 345600000).toISOString(),
        },
      ];

      return mockNews.sort((a, b) => 
        new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      );
    },
  },
});
