<template>
  <div>
    <!-- 月份选择 -->
    <div class="page-header">
      <div class="month-picker">
        <button @click="shiftMonth(-1)">‹</button>
        <span>{{ monthLabel }}</span>
        <button @click="shiftMonth(1)" :disabled="month >= currentMonth()">›</button>
      </div>
      <button class="btn btn-primary" @click="openAdd">+ 设置预算</button>
    </div>

    <!-- 总预算卡片 -->
    <div v-if="totalBudget" class="total-budget-card card">
      <div class="tb-header">
        <div>
          <div class="tb-label">本月总预算</div>
          <div class="tb-amount">{{ formatMoney(totalBudget.amount) }}</div>
        </div>
        <button class="btn btn-sm btn-outline" @click="editItem(totalBudget)">编辑</button>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: Math.min(totalBudget.percentage, 100) + '%', background: totalBudget.percentage >= 80 ? 'var(--danger)' : 'var(--primary)' }"></div>
      </div>
      <div class="tb-detail">
        <span>已用 {{ formatMoney(totalBudget.used) }}</span>
        <span :class="totalBudget.percentage >= 80 ? 'text-danger' : 'text-muted'">
          剩余 {{ formatMoney(Math.max(0, totalBudget.amount - totalBudget.used)) }} · {{ totalBudget.percentage }}%
        </span>
      </div>
    </div>

    <!-- 分类预算 -->
    <div class="card" style="margin-top:16px">
      <div class="card-title">分类预算</div>
      <div v-if="categoryBudgets.length" class="budget-list">
        <div v-for="b in categoryBudgets" :key="b.id" class="budget-row">
          <div class="b-icon" :style="{ background: b.category_color + '20' }">{{ b.category_icon }}</div>
          <div class="b-info">
            <div class="b-header">
              <span class="b-name">{{ b.category_name }}</span>
              <span class="text-sm text-muted">{{ formatMoney(b.used) }} / {{ formatMoney(b.amount) }}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" :style="{ width: Math.min(b.percentage, 100) + '%', background: b.percentage >= 80 ? 'var(--danger)' : b.category_color }"></div>
            </div>
            <div class="text-sm" :class="b.percentage >= 80 ? 'text-danger' : 'text-muted'" style="text-align:right; margin-top:4px">{{ b.percentage }}%</div>
          </div>
          <div class="b-actions">
            <button class="icon-btn" @click="editItem(b)" title="编辑">✏️</button>
            <button class="icon-btn" @click="deleteItem(b)" title="删除">🗑️</button>
          </div>
        </div>
      </div>
      <div v-else class="empty">
        <div class="empty-icon">🎯</div>
        <div>还没有设置分类预算</div>
        <div class="text-sm text-muted">为每个分类设定月度上限，更好地控制开支</div>
      </div>
    </div>

    <!-- 添加/编辑弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal">
        <div class="modal-title">{{ editingId ? '编辑预算' : '设置预算' }}</div>
        <div class="form-group">
          <label class="label">预算范围</label>
          <select v-model="form.category_id" class="input">
            <option :value="null">📊 总预算（全部支出）</option>
            <option v-for="c in expenseCategories" :key="c.id" :value="c.id">{{ c.icon }} {{ c.name }}</option>
          </select>
        </div>
        <div class="form-group">
          <label class="label">金额</label>
          <div class="amount-wrap">
            <span>¥</span>
            <input v-model="form.amount" type="number" step="0.01" min="0" class="input" placeholder="0.00" />
          </div>
        </div>
        <div class="form-group">
          <label class="label">月份</label>
          <input v-model="form.month" type="month" class="input" />
        </div>
        <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>
        <div class="modal-actions">
          <button class="btn btn-outline" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="save" :disabled="saving">{{ saving ? '保存中...' : '保存' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue';
import api from '../api';
import { useMainStore } from '../store';
import { formatMoney, currentMonth } from '../utils/format';

const store = useMainStore();
const month = ref(currentMonth());
const monthLabel = computed(() => { const [y,m] = month.value.split('-'); return `${y}年${Number(m)}月`; });
const budgets = ref([]);
const totalBudget = computed(() => budgets.value.find(b => !b.category_id) || null);
const categoryBudgets = computed(() => budgets.value.filter(b => b.category_id));
const expenseCategories = computed(() => store.expenseCategories);

const modalVisible = ref(false);
const editingId = ref(null);
const saving = ref(false);
const errorMsg = ref('');
const form = reactive({ category_id: null, amount: '', month: currentMonth() });

function shiftMonth(n) {
  const [y, m] = month.value.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  const next = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  if (next <= currentMonth()) month.value = next;
}

async function loadData() {
  if (!store.categories.length) await store.fetchCategories();
  const data = await api.get('/budgets', { params: { month: month.value } });
  budgets.value = data.budgets;
}

function openAdd() {
  editingId.value = null;
  form.category_id = null;
  form.amount = '';
  form.month = month.value;
  errorMsg.value = '';
  modalVisible.value = true;
}

function editItem(b) {
  editingId.value = b.id;
  form.category_id = b.category_id;
  form.amount = b.amount;
  form.month = month.value;
  errorMsg.value = '';
  modalVisible.value = true;
}

async function save() {
  errorMsg.value = '';
  if (!form.amount || Number(form.amount) < 0) { errorMsg.value = '请输入有效金额'; return; }
  saving.value = true;
  try {
    await api.post('/budgets', {
      month: form.month,
      amount: Number(form.amount),
      category_id: form.category_id,
    });
    modalVisible.value = false;
    loadData();
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    saving.value = false;
  }
}

async function deleteItem(b) {
  if (!confirm(`确定删除「${b.category_name || '总预算'}」的预算吗？`)) return;
  try {
    await api.delete(`/budgets/${b.id}`);
    loadData();
  } catch (e) {
    alert(e.message);
  }
}

watch(month, loadData);
onMounted(loadData);
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.month-picker { display: flex; align-items: center; gap: 12px; font-size: 18px; font-weight: 600; }
.month-picker button { width: 32px; height: 32px; border: 1px solid var(--border); background: #fff; border-radius: 8px; font-size: 18px; color: var(--text-muted); }
.month-picker button:disabled { opacity: 0.4; cursor: not-allowed; }
.month-picker span { min-width: 110px; text-align: center; }
.total-budget-card { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #fff; }
.total-budget-card.tb-header { display: flex; justify-content: space-between; }
.tb-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.tb-label { font-size: 13px; opacity: 0.85; margin-bottom: 4px; }
.tb-amount { font-size: 32px; font-weight: 700; }
.total-budget-card .btn-outline { color: #fff; border-color: rgba(255,255,255,0.4); }
.total-budget-card .progress-bar { background: rgba(255,255,255,0.25); }
.total-budget-card .progress-fill { background: #fff !important; }
.tb-detail { display: flex; justify-content: space-between; font-size: 13px; margin-top: 8px; }
.tb-detail .text-muted { color: rgba(255,255,255,0.8) !important; }
.tb-detail .text-danger { color: #fecaca !important; }
.card-title { font-size: 15px; font-weight: 600; margin-bottom: 16px; }
.budget-row { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--border); }
.budget-row:last-child { border-bottom: none; }
.b-icon { width: 42px; height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
.b-info { flex: 1; min-width: 0; }
.b-header { display: flex; justify-content: space-between; margin-bottom: 8px; }
.b-name { font-size: 14px; font-weight: 500; }
.progress-bar { height: 8px; background: var(--bg); border-radius: 4px; overflow: hidden; }
.progress-fill { height: 100%; border-radius: 4px; transition: width 0.3s; }
.b-actions { display: flex; gap: 2px; }
.icon-btn { border: none; background: transparent; padding: 6px; font-size: 15px; border-radius: 6px; }
.icon-btn:hover { background: var(--bg); }
.empty { text-align: center; padding: 40px 20px; color: var(--text-muted); }
.empty-icon { font-size: 36px; margin-bottom: 10px; }
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 20px; }
.modal { background: #fff; border-radius: 16px; padding: 28px; width: 100%; max-width: 420px; box-shadow: var(--shadow-lg); }
.modal-title { font-size: 18px; font-weight: 600; margin-bottom: 20px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }
.amount-wrap { display: flex; align-items: center; gap: 8px; }
.amount-wrap span { font-size: 20px; color: var(--text-muted); }
.error-msg { background: #fef2f2; color: var(--danger); padding: 8px 12px; border-radius: 6px; font-size: 13px; margin-bottom: 12px; }
</style>
