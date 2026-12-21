<template>
  <div class="layout">
    <!-- 侧边栏 -->
    <aside class="sidebar">
      <div class="logo">
        <span class="logo-icon">💰</span>
        <span class="logo-text">智账本</span>
      </div>

      <nav class="nav">
        <router-link v-for="item in navItems" :key="item.path" :to="item.path"
          :class="{ active: $route.path === item.path }">
          <span class="nav-icon">{{ item.icon }}</span>
          <span>{{ item.title }}</span>
        </router-link>
      </nav>

      <div class="sidebar-bottom">
        <div class="user-info">
          <div class="avatar">{{ (user?.username || 'U')[0].toUpperCase() }}</div>
          <div class="user-detail">
            <div class="user-name">{{ user?.username }}</div>
            <div class="user-email">{{ user?.email }}</div>
          </div>
        </div>
        <button class="logout-btn" @click="handleLogout">退出登录</button>
      </div>
    </aside>

    <!-- 主内容区 -->
    <main class="main">
      <header class="topbar">
        <h2>{{ currentTitle }}</h2>
        <span class="date">{{ today }}</span>
      </header>
      <div class="content">
        <router-view />
      </div>
    </main>

    <!-- 移动端底部导航 -->
    <nav class="mobile-nav">
      <router-link v-for="item in mobileItems" :key="item.path" :to="item.path"
        :class="{ active: $route.path === item.path }">
        <span>{{ item.icon }}</span>
        <small>{{ item.title }}</small>
      </router-link>
    </nav>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useMainStore } from '../store';

const router = useRouter();
const route = useRoute();
const store = useMainStore();
const user = computed(() => store.user);

const allNav = [
  { path: '/dashboard', title: '总览', icon: '📊' },
  { path: '/add', title: '记一笔', icon: '➕' },
  { path: '/transactions', title: '账单明细', icon: '📋' },
  { path: '/analysis', title: '分析报告', icon: '📈' },
  { path: '/budgets', title: '预算管理', icon: '🎯' },
];
const navItems = allNav;
const mobileItems = [allNav[0], allNav[1], allNav[2], allNav[3]];

const currentTitle = computed(() => route.meta.title || '总览');
const today = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });

function handleLogout() {
  store.logout();
  router.push('/login');
}

onMounted(() => {
  store.fetchCategories();
});
</script>

<style scoped>
.layout { display: flex; min-height: 100vh; }
.sidebar {
  width: 230px; background: #1e293b; color: #fff; display: flex; flex-direction: column;
  position: fixed; top: 0; left: 0; bottom: 0; z-index: 10;
}
.logo { padding: 24px 20px; display: flex; align-items: center; gap: 10px; font-size: 20px; font-weight: 700; border-bottom: 1px solid rgba(255,255,255,0.1); }
.logo-icon { font-size: 26px; }
.nav { padding: 16px 12px; flex: 1; }
.nav a {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; margin-bottom: 4px;
  border-radius: 8px; color: #94a3b8; font-size: 14px; transition: all 0.2s;
}
.nav a:hover { background: rgba(255,255,255,0.05); color: #fff; }
.nav a.active { background: var(--primary); color: #fff; }
.nav-icon { font-size: 18px; width: 24px; text-align: center; }
.sidebar-bottom { padding: 16px; border-top: 1px solid rgba(255,255,255,0.1); }
.user-info { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.avatar { width: 38px; height: 38px; border-radius: 50%; background: var(--primary); display: flex; align-items: center; justify-content: center; font-weight: 700; }
.user-detail { min-width: 0; }
.user-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.user-email { font-size: 11px; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.logout-btn { width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #94a3b8; border-radius: 6px; font-size: 12px; }
.logout-btn:hover { background: rgba(239,68,68,0.2); color: #fca5a5; }
.main { flex: 1; margin-left: 230px; min-width: 0; }
.topbar { background: #fff; padding: 16px 32px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border); }
.topbar h2 { font-size: 20px; }
.date { font-size: 13px; color: var(--text-muted); }
.content { padding: 28px 32px; max-width: 1400px; }
.mobile-nav { display: none; }

@media (max-width: 768px) {
  .sidebar { display: none; }
  .main { margin-left: 0; }
  .topbar { padding: 14px 16px; }
  .date { display: none; }
  .content { padding: 16px; }
  .mobile-nav {
    display: flex; position: fixed; bottom: 0; left: 0; right: 0; background: #fff;
    border-top: 1px solid var(--border); z-index: 10; padding: 8px 0;
  }
  .mobile-nav a { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; color: var(--text-muted); font-size: 20px; }
  .mobile-nav a.active { color: var(--primary); }
  .mobile-nav small { font-size: 11px; }
  .content { padding-bottom: 80px; }
}
</style>
