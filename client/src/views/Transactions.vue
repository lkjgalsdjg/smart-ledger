<template>
  <div>
    <!-- 筛选栏 -->
    <div class="card filter-bar">
      <div class="filter-row">
        <select v-model="filters.type" class="input" @change="loadData">
          <option value="">全部类型</option>
          <option value="expense">支出</option>
          <option value="income">收入</option>
        </select>
        <select v-model="filters.category_id" class="input" @change="loadData">
          <option value="">全部分类</option>
          <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.icon }} {{ c.name }}</option>
        </select>
        <input v-model="filters.keyword" class="input" placeholder="搜索备注..." @keyup.enter="loadData" />
        <button class="btn btn-outline btn-sm" @click="resetFilters">重置</button>
      </div>
    </div>

    <!-- 账目列表 -->
    <div class="card list-card">
      <div class="list-header">
        <span>共 {{ total }} 条记录</span>
        <span class="text-sm text-muted">按日期倒序</span>
      </div>

      <div v-if="list.length" class="transaction-list">
        <div v-for="t in list" :key="t.id" class="transaction-row">
          <div class="trans-icon" :style="{ background: t.category_color + '20' }">{{ t.category_icon }}</div>
          <div class="trans-info">
            <div class="trans-category">{{ t.category_name }}</div>
            <div class="trans-note text-sm text-muted">{{ t.note || '无备注' }} · {{ formatDate(t.trans_date) }}</div>
          </div>
          <div class="trans-amount" :class="t.type === 'income' ? 'text-success' : 'text-danger'">
            {{ t.type === 'income' ? '+' : '-' }}{{ formatMoney(t.amount) }}
          </div>
          <div class="trans-actions">
            <button class="icon-btn" @click="editItem(t)" title="编辑">✏️</button>
            <button class="icon-btn" @click="deleteItem(t)" title="删除">🗑️</button>
          </div>
        </div>
      </div>
      <div v-else class="empty">
        <div class="empty-icon">📋</div>
        <div>暂无记录</div>
        <router-link to="/add" class="btn btn-primary btn-sm mt-16">去记一笔</router-link>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="pagination">
        <button :disabled="page <= 1" @click="page--, loadData()">上一页</button>
        <span>第 {{ page }} / {{ Math.ceil(total / pageSize) }} 页</span>
        <button :disabled="page >= Math.ceil(total / pageSize)" @click="page++, loadData()">下一页</button>
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editVisible" class="modal-overlay" @click.self="editVisible = false">
      <div class="modal">
        <div class="modal-title">编辑记录</div>
        <div class="form-group">
          <label class="label">金额</label>
          <input v-model="editForm.amount" type="number" step="0.01" class="input" />
        </div>
        <div class="form-group">
          <label class="label">分类</label>
          <select v-model="editForm.category_id" class="input">
            <option v-for="c in filteredCats" :key="c.id" :value="c.id">{{ c.icon }} {{ c.name }}</option>
          </select>
        </div>
        <div class="form-group">
          <label class="label">备注</label>
          <input v-model="editForm.note" class="input" />
        </div>
        <div class="form-group">
          <label class="label">日期</label>
          <input v-model="editForm.trans_date" type="date" class="input" />
        </div>
        <div v-if="editError" class="error-msg">{{ editError }}</div>
        <div class="modal-actions">
          <button class="btn btn-outline" @click="editVisible = false">取消</button>
          <button class="btn btn-primary" @click="saveEdit">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api from '../api';
import { useMainStore } from '../store';
import { formatMoney, formatDate } from '../utils/format';

const store = useMainStore();
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 20;
const filters = reactive({ type: '', category_id: '', keyword: '' });

const editVisible = ref(false);
const editError = ref('');
const editForm = reactive({ id: null, amount: '', category_id: '', type: '', note: '', trans_date: '' });
const filteredCats = computed(() => store.categories.filter(c => c.type === editForm.type));

async function loadData() {
  const params = { page: page.value, page_size: pageSize };
  if (filters.type) params.type = filters.type;
  if (filters.category_id) params.category_id = filters.category_id;
  if (filters.keyword) params.keyword = filters.keyword;
  const data = await api.get('/transactions', { params });
  list.value = data.list;
  total.value = data.total;
}

function resetFilters() {
  filters.type = '';
  filters.category_id = '';
  filters.keyword = '';
  page.value = 1;
  loadData();
}

function editItem(t) {
  editForm.id = t.id;
  editForm.amount = t.amount;
  editForm.category_id = t.category_id;
  editForm.type = t.type;
  editForm.note = t.note || '';
  editForm.trans_date = t.trans_date;
  editError.value = '';
  editVisible.value = true;
}

async function saveEdit() {
  try {
    await api.put(`/transactions/${editForm.id}`, {
      amount: Number(editForm.amount),
      category_id: Number(editForm.category_id),
      type: editForm.type,
      note: editForm.note,
      trans_date: editForm.trans_date,
    });
    editVisible.value = false;
    loadData();
  } catch (e) {
    editError.value = e.message;
  }
}

async function deleteItem(t) {
  if (!confirm(`确定删除「${t.category_name} ¥${t.amount}」这条记录吗？`)) return;
  try {
    await api.delete(`/transactions/${t.id}`);
    loadData();
  } catch (e) {
    alert(e.message);
  }
}

onMounted(async () => {
  if (!store.categories.length) await store.fetchCategories();
  loadData();
});
</script>

<style scoped>
.filter-bar { padding: 16px; margin-bottom: 16px; }
.filter-row { display: flex; gap: 12px; flex-wrap: wrap; }
.filter-row .input { width: auto; flex: 1; min-width: 120px; }
.filter-row .btn { flex-shrink: 0; }
.list-card { padding: 0; overflow: hidden; }
.list-header { display: flex; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid var(--border); font-size: 14px; font-weight: 500; }
.transaction-row { display: flex; align-items: center; gap: 14px; padding: 14px 20px; border-bottom: 1px solid var(--border); transition: background 0.15s; }
.transaction-row:hover { background: #f8fafc; }
.transaction-row:last-child { border-bottom: none; }
.trans-icon { width: 42px; height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
.trans-info { flex: 1; min-width: 0; }
.trans-category { font-size: 14px; font-weight: 500; }
.trans-note { margin-top: 2px; }
.trans-amount { font-size: 16px; font-weight: 600; white-space: nowrap; }
.trans-actions { display: flex; gap: 4px; opacity: 0; transition: opacity 0.2s; }
.transaction-row:hover .trans-actions { opacity: 1; }
.icon-btn { border: none; background: transparent; padding: 6px; font-size: 15px; border-radius: 6px; }
.icon-btn:hover { background: var(--bg); }
.empty { padding: 60px 20px; text-align: center; color: var(--text-muted); }
.empty-icon { font-size: 40px; margin-bottom: 12px; }
.pagination { display: flex; justify-content: center; align-items: center; gap: 16px; padding: 16px; border-top: 1px solid var(--border); font-size: 13px; }
.pagination button { padding: 6px 14px; border: 1px solid var(--border); background: #fff; border-radius: 6px; font-size: 13px; }
.pagination button:disabled { opacity: 0.4; cursor: not-allowed; }
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 20px; }
.modal { background: #fff; border-radius: 16px; padding: 28px; width: 100%; max-width: 420px; box-shadow: var(--shadow-lg); }
.modal-title { font-size: 18px; font-weight: 600; margin-bottom: 20px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }
.error-msg { background: #fef2f2; color: var(--danger); padding: 8px 12px; border-radius: 6px; font-size: 13px; margin-bottom: 12px; }
@media (max-width: 600px) { .trans-actions { opacity: 1; } .trans-amount { font-size: 14px; } .filter-row .input { min-width: 100%; } }
</style>
