<template>
  <main class="container">
    <h1>Admin Login</h1>
    <form @submit.prevent="submit" class="form">
      <label>Email<input v-model="email" type="email" required /></label>
      <label>Password<input v-model="password" type="password" required minlength="8" /></label>
      <p v-if="error" class="err">{{ error }}</p>
      <BaseButton :loading="loading" type="submit">Login</BaseButton>
    </form>
  </main>
</template>
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '../../components/ui/BaseButton.vue'
import { api } from '../../lib/api'
const email = ref(''); const password = ref(''); const loading = ref(false); const error = ref('')
const router = useRouter()
async function submit() {
  loading.value=true; error.value=''
  try {
    const result = await api('/api/auth/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({email:email.value,password:password.value}) })
    if (!result.ok) { error.value='Invalid credentials' }
    else {
      localStorage.removeItem('token')
      localStorage.removeItem('admin')
      router.push('/admin')
    }
  } catch(e){ error.value='Network error' } finally { loading.value=false }
}
</script>
<style scoped>
.container { max-width:400px; margin:40px auto; padding:24px; }
.form { display:flex; flex-direction:column; gap:12px; }
label { display:flex; flex-direction:column; gap:4px; }
input { padding:8px 10px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-surface); color:var(--color-text); }
.err { color:#dc2626; }
</style>