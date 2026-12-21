import { defineStore } from 'pinia';
import api from '../api';

export const useMainStore = defineStore('main', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    categories: [],
    loading: false,
  }),

  getters: {
    expenseCategories: (state) => state.categories.filter(c => c.type === 'expense'),
    incomeCategories: (state) => state.categories.filter(c => c.type === 'income'),
    isLoggedIn: (state) => !!localStorage.getItem('token'),
  },

  actions: {
    async login(data) {
      const result = await api.post('/auth/login', data);
      this.setUser(result);
      return result;
    },

    async register(data) {
      const result = await api.post('/auth/register', data);
      this.setUser(result);
      return result;
    },

    setUser(result) {
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      this.user = result.user;
    },

    logout() {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      this.user = null;
      this.categories = [];
    },

    async fetchCategories() {
      try {
        this.categories = await api.get('/categories');
      } catch (e) { /* 静默处理 */ }
    },
  },
});
