import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { public: true },
  },
  {
    path: '/',
    component: () => import('../views/Layout.vue'),
    children: [
      { path: '', redirect: '/dashboard' },
      { path: 'dashboard', name: 'Dashboard', component: () => import('../views/Dashboard.vue'), meta: { title: '总览' } },
      { path: 'add', name: 'AddTransaction', component: () => import('../views/AddTransaction.vue'), meta: { title: '记一笔' } },
      { path: 'transactions', name: 'Transactions', component: () => import('../views/Transactions.vue'), meta: { title: '账单明细' } },
      { path: 'analysis', name: 'Analysis', component: () => import('../views/Analysis.vue'), meta: { title: '分析报告' } },
      { path: 'budgets', name: 'Budgets', component: () => import('../views/Budgets.vue'), meta: { title: '预算管理' } },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token');
  if (!to.meta.public && !token) {
    next('/login');
  } else if (to.path === '/login' && token) {
    next('/dashboard');
  } else {
    next();
  }
});

export default router;
