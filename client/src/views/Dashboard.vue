<template>
  <div>
    <!-- 月份选择 -->
    <div class="page-header">
      <div class="month-picker">
        <button @click="shiftMonth(-1)">‹</button>
        <span>{{ monthLabel }}</span>
        <button @click="shiftMonth(1)" :disabled="month >= currentMonth()">›</button>
      </div>
      <router-link to="/add" class="btn btn-primary">+ 记一笔</router-link>
    </div>

    <!-- 概览卡片 -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon income">💰</div>
        <div class="stat-info">
          <div class="stat-label">本月收入</div>
          <div class="stat-value text-success">{{ formatMoney(summary.income) }}</div>
          <div class="stat-sub">{{ summary.income_count }} 笔收入</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon expense">💸</div>
        <div class="stat-info">
          <div class="stat-label">本月支出</div>
          <div class="stat-value text-danger">{{ formatMoney(summary.expense) }}</div>
          <div class="stat-sub">{{ summary.expense_count }} 笔支出</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon balance">🏦</div>
        <div class="stat-info">
          <div class="stat-label">本月结余</div>
          <div class="stat-value" :class="summary.balance >= 0 ? 'text-success' : 'text-danger'">
            {{ formatMoney(summary.balance) }}
          </div>
          <div class="stat-sub">{{ summary.balance >= 0 ? '收支健康' : '入不敷出' }}</div>
        </div>
      </div>
    </div>

    <!-- 图表区域 -->
    <div class="charts-grid">
      <div class="card chart-card">
        <div class="card-title">收支趋势 <span class="sub">近6个月</span></div>
        <div ref="trendChart" class="chart"></div>
      </div>
      <div class="card chart-card">
        <div class="card-title">支出分类占比</div>
        <div ref="pieChart" class="chart"></div>
      </div>
    </div>

    <!-- 预算概览 + 最近账目 -->
    <div class="bottom-grid">
      <div class="card">
        <div class="card-title">预算使用情况
          <router-link to="/budgets" class="link">管理 →</router-link>
        </div>
        <div v-if="budgets.length" class="budget-list">
          <div v-for="b in budgets" :key="b.id" class="budget-item">
            <div class="budget-info">
              <span>{{ b.category_name || '总预算' }}</span>
              <span class="text-sm">{{ formatMoney(b.used) }} / {{ formatMoney(b.amount) }}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" :style="{ width: Math.min(b.percentage, 100) + '%', background: b.percentage >= 80 ? 'var(--danger)' : 'var(--primary)' }"></div>
            </div>
            <div class="text-sm text-muted" style="text-align:right">{{ b.percentage }}%</div>
          </div>
        </div>
        <div v-else class="empty-small">暂未设置预算，<router-link to="/budgets" class="link">去设置</router-link></div>
      </div>

      <div class="card">
        <div class="card-title">最近记录
          <router-link to="/transactions" class="link">查看全部 →</router-link>
        </div>
        <div v-if="recent.length" class="recent-list">
          <div v-for="t in recent" :key="t.id" class="recent-item">
            <div class="recent-icon" :style="{ background: t.category_color + '20' }">{{ t.category_icon }}</div>
            <div class="recent-detail">
              <div class="recent-name">{{ t.category_name }}</div>
              <div class="recent-note text-sm text-muted">{{ t.note || formatDate(t.trans_date) }}</div>
            </div>
            <div class="recent-amount" :class="t.type === 'income' ? 'text-success' : 'text-danger'">
              {{ t.type === 'income' ? '+' : '-' }}{{ formatMoney(t.amount) }}
            </div>
          </div>
        </div>
        <div v-else class="empty-small">本月还没有记录，<router-link to="/add" class="link">去记一笔</router-link></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import * as echarts from 'echarts';
import api from '../api';
import { formatMoney, formatDate, currentMonth } from '../utils/format';

const month = ref(currentMonth());
const monthLabel = computed(() => {
  const [y, m] = month.value.split('-');
  return `${y}年${Number(m)}月`;
});

const summary = ref({ income: 0, expense: 0, balance: 0, income_count: 0, expense_count: 0 });
const budgets = ref([]);
const recent = ref([]);
const trendChart = ref(null);
const pieChart = ref(null);
let trendInstance = null;
let pieInstance = null;

function shiftMonth(n) {
  const [y, m] = month.value.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  const next = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  if (next <= currentMonth()) month.value = next;
}

async function loadData() {
  const [sum, trend, cats, bud, list] = await Promise.all([
    api.get('/stats/summary', { params: { month: month.value } }),
    api.get('/stats/trend', { params: { months: 6 } }),
    api.get('/stats/category', { params: { month: month.value, type: 'expense' } }),
    api.get('/budgets', { params: { month: month.value } }),
    api.get('/transactions', { params: { month: month.value, page_size: 5 } }),
  ]);
  summary.value = sum;
  budgets.value = bud.budgets.filter(b => b.amount > 0);
  recent.value = list.list;
  await nextTick();
  renderTrend(trend);
  renderPie(cats);
}

function renderTrend(data) {
  if (!trendChart.value) return;
  if (!trendInstance) trendInstance = echarts.init(trendChart.value);
  trendInstance.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['收入', '支出'], bottom: 0 },
    grid: { left: 10, right: 10, top: 20, bottom: 40, containLabel: true },
    xAxis: { type: 'category', data: data.map(d => d.month.slice(5) + '月'), axisLine: { lineStyle: { color: '#cbd5e1' } }, axisLabel: { color: '#64748b' } },
    yAxis: { type: 'value', axisLabel: { color: '#64748b', formatter: v => v >= 1000 ? (v/1000)+'k' : v }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
    series: [
      { name: '收入', type: 'bar', data: data.map(d => d.income), itemStyle: { color: '#10b981', borderRadius: [4,4,0,0] }, barMaxWidth: 24 },
      { name: '支出', type: 'bar', data: data.map(d => d.expense), itemStyle: { color: '#ef4444', borderRadius: [4,4,0,0] }, barMaxWidth: 24 },
    ],
  });
}

function renderPie(data) {
  if (!pieChart.value) return;
  if (!pieInstance) pieInstance = echarts.init(pieChart.value);
  pieInstance.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: ¥{c} ({d}%)' },
    legend: { type: 'scroll', orient: 'vertical', right: 0, top: 'center', textStyle: { fontSize: 11 } },
    series: [{
      type: 'pie', radius: ['45%', '70%'], center: ['35%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data: data.map(d => ({ name: d.name, value: d.value, itemStyle: { color: d.color } })),
    }],
  });
}

function handleResize() {
  trendInstance?.resize();
  pieInstance?.resize();
}

watch(month, loadData);
onMounted(loadData);
onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  trendInstance?.dispose();
  pieInstance?.dispose();
});
window.addEventListener('resize', handleResize);
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.month-picker { display: flex; align-items: center; gap: 12px; font-size: 18px; font-weight: 600; }
.month-picker button { width: 32px; height: 32px; border: 1px solid var(--border); background: #fff; border-radius: 8px; font-size: 18px; color: var(--text-muted); }
.month-picker button:disabled { opacity: 0.4; cursor: not-allowed; }
.month-picker span { min-width: 110px; text-align: center; }

.stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 20px; }
.stat-card { background: #fff; border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); display: flex; align-items: center; gap: 16px; }
.stat-icon { width: 52px; height: 52px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px; flex-shrink: 0; }
.stat-icon.income { background: #d1fae5; }
.stat-icon.expense { background: #fee2e2; }
.stat-icon.balance { background: #e0e7ff; }
.stat-label { font-size: 13px; color: var(--text-muted); margin-bottom: 4px; }
.stat-value { font-size: 24px; font-weight: 700; }
.stat-sub { font-size: 12px; color: var(--text-muted); margin-top: 4px; }

.charts-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 16px; margin-bottom: 20px; }
.card-title { font-size: 15px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; }
.card-title .sub { font-size: 12px; color: var(--text-muted); font-weight: 400; }
.card-title .link { font-size: 12px; color: var(--primary); font-weight: 400; }
.chart { height: 280px; width: 100%; }

.bottom-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.budget-item { margin-bottom: 14px; }
.budget-info { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px; }
.progress-bar { height: 8px; background: var(--bg); border-radius: 4px; overflow: hidden; margin-bottom: 2px; }
.progress-fill { height: 100%; border-radius: 4px; transition: width 0.3s; }
.recent-item { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border); }
.recent-item:last-child { border-bottom: none; }
.recent-icon { width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0; }
.recent-detail { flex: 1; min-width: 0; }
.recent-name { font-size: 14px; font-weight: 500; }
.recent-note { margin-top: 2px; }
.recent-amount { font-weight: 600; font-size: 14px; white-space: nowrap; }
.empty-small { color: var(--text-muted); font-size: 13px; padding: 20px 0; text-align: center; }

@media (max-width: 1024px) {
  .stats-grid { grid-template-columns: 1fr; }
  .charts-grid, .bottom-grid { grid-template-columns: 1fr; }
}
</style>
