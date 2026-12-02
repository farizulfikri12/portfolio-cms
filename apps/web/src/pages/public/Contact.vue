<template>
  <main class="stage">
    <div class="intro">
      <p class="num">04</p>
      <h1>Contact</h1>
      <p class="lede">Send a note. It is saved with the other messages in the admin.</p>
    </div>
    <form @submit.prevent="submit" class="form">
      <label>Name<input v-model="form.name" required minlength="2" maxlength="100" autocomplete="name" /></label>
      <label>Email<input v-model="form.email" type="email" required autocomplete="email" /></label>
      <label>Subject<input v-model="form.subject" maxlength="150" /></label>
      <label>Message<textarea v-model="form.message" required minlength="10" maxlength="2000" rows="6"></textarea></label>
      <p v-if="error" class="err" role="alert">{{ error }}</p>
      <p v-if="success" class="ok" role="status">Message sent. Thank you.</p>
      <BaseButton :loading="loading" type="submit">Send</BaseButton>
    </form>
  </main>
</template>
<script setup>
import { ref } from 'vue'
import BaseButton from '../../components/ui/BaseButton.vue'
import { api } from '../../lib/api'
const form = ref({ name:'', email:'', subject:'', message:'' })
const loading = ref(false); const error = ref(''); const success = ref(false)
async function submit() {
  loading.value = true; error.value=''; success.value=false
  try {
    const result = await api('/api/contact', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(form.value) })
    if (!result.ok) { error.value = result.error?.message || 'Failed' } else { success.value=true; form.value={name:'',email:'',subject:'',message:''} }
  } catch { error.value='Network error' } finally { loading.value=false }
}
</script>
<style scoped>
.stage {
  width: var(--page);
  margin: 0 auto;
  padding: 64px 0 24px;
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(280px, 1fr);
  gap: 48px;
  align-items: start;
}
.num { margin: 0; color: var(--color-primary); letter-spacing: 0.14em; font-size: 12px; }
h1 { margin: 12px 0 0; font-size: clamp(48px, 7vw, 84px); line-height: 0.95; }
.lede { color: var(--color-muted); max-width: 32ch; font-size: 18px; }
.form { display: flex; flex-direction: column; gap: 18px; padding-top: 12px; }
label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-muted);
}
input, textarea {
  padding: 12px 0;
  border: 0;
  border-bottom: 1px solid var(--color-border);
  border-radius: 0;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  letter-spacing: 0;
  text-transform: none;
  font-size: 16px;
}
.err { color: var(--color-danger); letter-spacing: 0; text-transform: none; font-size: 14px; }
.ok { color: var(--color-success); letter-spacing: 0; text-transform: none; font-size: 14px; }
@media (max-width: 800px) {
  .stage { width: calc(100% - 32px); grid-template-columns: 1fr; }
}
</style>
