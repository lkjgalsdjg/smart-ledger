<template>
  <div>
    <div class="page-header">
      <div class="month-picker">
        <button @click="shiftMonth(-1)">‹</button>
        <span>{{ monthLabel }}</span>
        <button @click="shiftMonth(1)" :disabled="month >= currentMonth()">›</button>
      </div>
    </div>

    <!-- 消费洞察 -->
    <div class="insights-section">
      <h3 class="section-title">🔍 智能消费洞察</h3>
      <div v-if="insights.length" class="insight-list">
        <div v-for="(item, i) in insights" :key="i" :class="['insight-card', item.type]">
          <div class="insight-icon">{{ item.icon }}</div>
          <div class="insight-content">
            <div class="insight-title">{{ item.title }}</div>
            <div class="insight-detail">{{ item.detail }}</div>
          </div>
        </div>
      </div>
      <div v-else class="card empty">暂无足够数据生成洞察，多记几笔吧～</div>
    </div>

    <!-- 图表区域 -->
    <div class="charts-grid">
      <div class="card chart-card">
        <div class="card-title">每日支出趋势 <span class="sub">{{ monthLabel }}</span></div>
        <div ref="dailyChart" class="chart"></div>
      </div>
      <div class="card chart-card">
        <div class="card-title">收入分类占比</div>
        <div ref="incomePie" class="chart"></div>
      </div>
    </div>

    <div class="card chart-card full">
      <div class="card-title">支出分类排行 <span class="sub">{{ monthLabel }}</span></div>
      <div ref="barChart" class="chart chart-bar"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import * as echarts from 'echarts';
import api from '../api';
import { currentMonth } from '../utils/format';

const month = ref(currentMonth());
const monthLabel = computed(() => { const [y,m] = month.value.split('-'); return `${y}年${Number(m)}月`; });
const insights = ref([]);

const dailyChart = ref(null);
const incomePie = ref(null);
const barChart = ref(null);
let charts = {};

function shiftMonth(n) {
  const [y, m] = month.value.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  const next = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  if (next <= currentMonth()) month.value = next;
}

async function loadData() {
  const [ins, daily, income, expense] = await Promise.all([
    api.get('/stats/insights', { params: { month: month.value } }),
    api.get('/stats/daily', { params: { month: month.value } }),
    api.get('/stats/category', { params: { month: month.value, type: 'income' } }),
    api.get('/stats/category', { params: { month: month.value, type: 'expense' } }),
  ]);
  insights.value = ins;
  await nextTick();
  renderDaily(daily);
  renderIncomePie(income);
  renderBar(expense);
}

function initChart(el, key) {
  if (!el) return null;
  if (!charts[key]) charts[key] = echarts.init(el);
  return charts[key];
}

function renderDaily(data) {
  const c = initChart(dailyChart.value, 'daily');
  if (!c) return;
  c.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 10, right: 20, top: 30, bottom: 30, containLabel: true },
    xAxis: { type: 'category', data: data.map(d => d.day + '日'), axisLabel: { color: '#64748b', interval: Math.max(0, Math.floor(data.length / 8) - 1) } },
    yAxis: { type: 'value', axisLabel: { color: '#64748b', formatter: v => v >= 1000 ? (v/1000)+'k' : v }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
    series: [{ type: 'line', data: data.map(d => d.amount), smooth: true, symbol: 'circle', symbolSize: 6,
      lineStyle: { color: '#6366f1', width: 3 }, itemStyle: { color: '#6366f1' },
      areaStyle: { color: new echarts.graphic.LinearGradient(0,0,0,1, [{ offset: 0, color: 'rgba(99,102,241,0.3)' }, { offset: 1, color: 'rgba(99,102,241,0.02)' }]) } }],
  });
}

function renderIncomePie(data) {
  const c = initChart(incomePie.value, 'income');
  if (!c) return;
  c.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: ¥{c} ({d}%)' },
    legend: { type: 'scroll', orient: 'vertical', right: 0, top: 'center', textStyle: { fontSize: 11 } },
    series: [{ type: 'pie', radius: ['45%','70%'], center: ['35%','50%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, label: { show: false },
      data: data.map(d => ({ name: d.name, value: d.value, itemStyle: { color: d.color } })) }],
  });
}

function renderBar(data) {
  const c = initChart(barChart.value, 'bar');
  if (!c) return;
  const sorted = [...data].reverse();
  c.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: '{b}: ¥{c}' },
    grid: { left: 10, right: 60, top: 10, bottom: 10, containLabel: true },
    xAxis: { type: 'value', axisLabel: { formatter: v => v >= 1000 ? (v/1000)+'k' : v }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
    yAxis: { type: 'category', data: sorted.map(d => d.name), axisLabel: { color: '#475569' } },
    series: [{ type: 'bar', data: sorted.map(d => ({ value: d.value, itemStyle: { color: d.color, borderRadius: [0,4,4,0] } })), barMaxWidth: 24,
      label: { show: true, position: 'right', formatter: p => '¥' + p.value, color: '#64748b', fontSize: 11 } }],
  });
}

function handleResize() { Object.values(charts).forEach(c => c?.resize()); }
watch(month, loadData);
onMounted(loadData);
onUnmounted(() => { window.removeEventListener('resize', handleResize); Object.values(charts).forEach(c => c?.dispose()); });
window.addEventListener('resize', handleResize);
</script>

<style scoped>
.page-header { margin-bottom: 20px; }
.month-picker { display: flex; align-items: center; gap: 12px; font-size: 18px; font-weight: 600; }
.month-picker button { width: 32px; height: 32px; border: 1px solid var(--border); background: #fff; border-radius: 8px; font-size: 18px; color: var(--text-muted); }
.month-picker button:disabled { opacity: 0.4; cursor: not-allowed; }
.month-picker span { min-width: 110px; text-align: center; }
.section-title { font-size: 16px; margin-bottom: 14px; }
.insights-section { margin-bottom: 24px; }
.insight-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; }
.insight-card { display: flex; gap: 12px; padding: 16px; border-radius: var(--radius); border-left: 4px solid; background: #fff; box-shadow: var(--shadow); }
.insight-card.warning { border-color: var(--warning); background: #fffbeb; }
.insight-card.good { border-color: var(--success); background: #ecfdf5; }
.insight-card.info { border-color: var(--primary); background: #eef2ff; }
.insight-icon { font-size: 24px; flex-shrink: 0; }
.insight-title { font-size: 14px; font-weight: 600; margin-bottom: 4px; }
.insight-detail { font-size: 13px; color: var(--text-muted); line-height: 1.5; }
.charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
.chart-card.full { width: 100%; }
.card-title { font-size: 15px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; }
.card-title .sub { font-size: 12px; color: var(--text-muted); font-weight: 400; }
.chart { height: 280px; width: 100%; }
.chart-bar { height: 300px; }
.empty { text-align: center; color: var(--text-muted); padding: 30px; }
@media (max-width: 900px) { .charts-grid { grid-template-columns: 1fr; } }
</style>
