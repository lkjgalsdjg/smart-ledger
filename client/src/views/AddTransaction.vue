<template>
  <div class="add-page">
    <!-- 类型切换 -->
    <div class="type-switch">
      <button :class="{ active: form.type === 'expense', danger: form.type === 'expense' }" @click="switchType('expense')">- 支出</button>
      <button :class="{ active: form.type === 'income', success: form.type === 'income' }" @click="switchType('income')">+ 收入</button>
    </div>

    <div class="card form-card">
      <!-- 金额输入 -->
      <div class="amount-input-wrap">
        <span class="currency">¥</span>
        <input v-model="form.amount" type="number" step="0.01" min="0" placeholder="0.00" class="amount-input" />
      </div>

      <!-- 分类选择 -->
      <div class="form-group">
        <label class="label">选择分类</label>
        <div class="category-grid">
          <button v-for="cat in categories" :key="cat.id" type="button"
            :class="['category-btn', { selected: form.category_id === cat.id }]"
            @click="form.category_id = cat.id">
            <span class="cat-icon" :style="{ background: cat.color + '20' }">{{ cat.icon }}</span>
            <span class="cat-name">{{ cat.name }}</span>
          </button>
        </div>
      </div>

      <!-- 备注 -->
      <div class="form-group">
        <label class="label">备注（可选）</label>
        <input v-model="form.note" class="input" placeholder="这笔钱花在什么上了？" maxlength="200" />
      </div>

      <!-- 日期 -->
      <div class="form-group">
        <label class="label">日期</label>
        <input v-model="form.trans_date" type="date" class="input" />
      </div>

      <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>

      <button class="btn btn-primary submit-btn" @click="handleSubmit" :disabled="loading">
        {{ loading ? '保存中...' : '保存记录' }}
      </button>
    </div>

    <!-- 成功提示 -->
    <div v-if="showSuccess" class="toast">
      <span>✅</span> 记账成功！
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue';
import api from '../api';
import { useMainStore } from '../store';
import { formatDate } from '../utils/format';

const store = useMainStore();
const categories = computed(() => form.type === 'expense' ? store.expenseCategories : store.incomeCategories);

const form = reactive({
  type: 'expense',
  amount: '',
  category_id: null,
  note: '',
  trans_date: formatDate(new Date()),
});

const loading = ref(false);
const errorMsg = ref('');
const showSuccess = ref(false);

function switchType(type) {
  form.type = type;
  form.category_id = null;
}

watch(categories, (cats) => {
  if (cats.length && !cats.find(c => c.id === form.category_id)) {
    form.category_id = cats[0].id;
  }
}, { immediate: true, deep: true });

async function handleSubmit() {
  errorMsg.value = '';
  if (!form.amount || Number(form.amount) <= 0) {
    errorMsg.value = '请输入有效金额';
    return;
  }
  if (!form.category_id) {
    errorMsg.value = '请选择分类';
    return;
  }

  loading.value = true;
  try {
    await api.post('/transactions', {
      amount: Number(form.amount),
      category_id: form.category_id,
      type: form.type,
      note: form.note,
      trans_date: form.trans_date,
    });
    // 重置表单
    form.amount = '';
    form.note = '';
    showSuccess.value = true;
    setTimeout(() => { showSuccess.value = false; }, 2000);
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  if (!store.categories.length) store.fetchCategories();
});
</script>

<style scoped>
.add-page { max-width: 640px; margin: 0 auto; }
.type-switch { display: flex; gap: 12px; margin-bottom: 20px; }
.type-switch button { flex: 1; padding: 14px; border: 2px solid var(--border); background: #fff; border-radius: 12px; font-size: 16px; font-weight: 600; color: var(--text-muted); transition: all 0.2s; }
.type-switch button.active.danger { border-color: var(--danger); background: #fef2f2; color: var(--danger); }
.type-switch button.active.success { border-color: var(--success); background: #ecfdf5; color: var(--success); }
.form-card { padding: 32px; }
.amount-input-wrap { display: flex; align-items: center; justify-content: center; padding: 20px 0 30px; }
.currency { font-size: 32px; color: var(--text-muted); margin-right: 8px; }
.amount-input { border: none; outline: none; font-size: 48px; font-weight: 700; text-align: center; width: 260px; color: var(--text); background: transparent; }
.amount-input::placeholder { color: #cbd5e1; }
.amount-input::-webkit-inner-spin-button { -webkit-appearance: none; }
.category-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.category-btn { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 4px; border: 2px solid transparent; border-radius: 10px; background: var(--bg); transition: all 0.2s; }
.category-btn:hover { background: var(--primary-light); }
.category-btn.selected { border-color: var(--primary); background: var(--primary-light); }
.cat-icon { width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 18px; }
.cat-name { font-size: 12px; color: var(--text-muted); }
.category-btn.selected .cat-name { color: var(--primary); font-weight: 600; }
.submit-btn { width: 100%; padding: 14px; font-size: 16px; margin-top: 8px; }
.error-msg { background: #fef2f2; color: var(--danger); padding: 10px 12px; border-radius: 8px; font-size: 13px; margin-bottom: 12px; }
.toast { position: fixed; top: 80px; left: 50%; transform: translateX(-50%); background: #1e293b; color: #fff; padding: 12px 24px; border-radius: 8px; font-size: 14px; z-index: 100; box-shadow: var(--shadow-lg); animation: slideDown 0.3s ease; }
@keyframes slideDown { from { opacity: 0; transform: translate(-50%, -20px); } to { opacity: 1; transform: translate(-50%, 0); } }
@media (max-width: 480px) { .category-grid { grid-template-columns: repeat(3, 1fr); } .form-card { padding: 20px; } .amount-input { font-size: 40px; width: 220px; } }
</style>
