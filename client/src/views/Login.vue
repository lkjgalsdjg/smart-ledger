<template>
  <div class="login-page">
    <div class="login-card">
      <!-- 品牌区 -->
      <div class="brand">
        <div class="brand-icon">💰</div>
        <h1>记账本</h1>
        <p>让每一分钱都花得明白</p>
      </div>

      <!-- Tab 切换 -->
      <div class="tabs">
        <button :class="{ active: mode === 'login' }" @click="mode = 'login'">登录</button>
        <button :class="{ active: mode === 'register' }" @click="mode = 'register'">注册</button>
      </div>

      <!-- 表单 -->
      <form @submit.prevent="handleSubmit">
        <div class="form-group" v-if="mode === 'register'">
          <label class="label">用户名</label>
          <input v-model="form.username" class="input" placeholder="3-30个字符" required />
        </div>
        <div class="form-group">
          <label class="label">{{ mode === 'login' ? '用户名 / 邮箱' : '邮箱' }}</label>
          <input v-model="form.account" class="input" :type="mode === 'login' ? 'text' : 'email'" placeholder="请输入" required />
        </div>
        <div class="form-group">
          <label class="label">密码</label>
          <input v-model="form.password" class="input" type="password" placeholder="至少6位" required />
        </div>

        <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>

        <button type="submit" class="btn btn-primary submit-btn" :disabled="loading">
          {{ loading ? '请稍候...' : (mode === 'login' ? '登录' : '注册并登录') }}
        </button>
      </form>

      <div class="tip">💡 首次使用？注册后系统会自动为你创建默认分类</div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useMainStore } from '../store';

const router = useRouter();
const store = useMainStore();
const mode = ref('login');
const loading = ref(false);
const errorMsg = ref('');
const form = reactive({ username: '', account: '', password: '' });

async function handleSubmit() {
  errorMsg.value = '';
  loading.value = true;
  try {
    if (mode.value === 'login') {
      await store.login({ account: form.account, password: form.password });
    } else {
      await store.register({ username: form.username, email: form.account, password: form.password });
    }
    router.push('/dashboard');
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}
.login-card {
  width: 100%;
  max-width: 400px;
  background: #fff;
  border-radius: 20px;
  padding: 40px;
  box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
}
.brand { text-align: center; margin-bottom: 30px; }
.brand-icon { font-size: 48px; margin-bottom: 10px; }
.brand h1 { font-size: 28px; color: var(--text); margin-bottom: 6px; }
.brand p { color: var(--text-muted); font-size: 14px; }
.tabs { display: flex; background: var(--bg); border-radius: 8px; padding: 4px; margin-bottom: 24px; }
.tabs button {
  flex: 1; padding: 10px; border: none; background: transparent;
  border-radius: 6px; font-size: 14px; color: var(--text-muted); transition: all 0.2s;
}
.tabs button.active { background: #fff; color: var(--primary); font-weight: 600; box-shadow: var(--shadow); }
.submit-btn { width: 100%; padding: 12px; font-size: 15px; margin-top: 8px; }
.submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.error-msg { background: #fef2f2; color: var(--danger); padding: 10px 12px; border-radius: 8px; font-size: 13px; margin-bottom: 12px; }
.tip { text-align: center; font-size: 12px; color: var(--text-muted); margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--border); }
</style>
