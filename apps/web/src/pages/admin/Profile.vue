<template>
  <main class="container">
    <h1>Profile</h1>
    <p v-if="loading" class="muted">Loading…</p>
    <form v-else class="editor" @submit.prevent="save">
      <label>Full name<input v-model="form.full_name" required /></label>
      <label>Title<input v-model="form.title" required /></label>
      <label>Bio<textarea v-model="form.bio" required></textarea></label>
      <label>Avatar URL<input v-model="form.avatar_url" type="url" /></label>
      <label>Location<input v-model="form.location" /></label>
      <label>Email<input v-model="form.email" type="email" /></label>
      <label>GitHub<input v-model="form.github_url" type="url" /></label>
      <label>LinkedIn<input v-model="form.linkedin_url" type="url" /></label>
      <label>Website<input v-model="form.website_url" type="url" /></label>
      <p v-if="error" class="err" role="alert">{{ error }}</p>
      <p v-if="saved" class="ok">Saved.</p>
      <BaseButton type="submit" :loading="saving">Save</BaseButton>
    </form>
  </main>
</template>
<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '../../components/ui/BaseButton.vue'
import { api } from '../../lib/api'

const router = useRouter()
const loading = ref(true)
const saving = ref(false)
const saved = ref(false)
const error = ref('')
const form = ref(emptyForm())

function emptyForm() {
  return {
    full_name: '', title: '', bio: '', avatar_url: '', location: '',
    email: '', github_url: '', linkedin_url: '', website_url: '',
  }
}

function denied(status) {
  if (status !== 401) return false
  router.push('/admin/login')
  return true
}

onMounted(async () => {
  const result = await api('/api/profile')
  loading.value = false
  if (!result.ok || !result.data) return
  form.value = { ...emptyForm(), ...result.data }
})

async function save() {
  saving.value = true
  saved.value = false
  error.value = ''
  try {
    const result = await api('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: form.value.full_name,
        title: form.value.title,
        bio: form.value.bio,
        avatar_url: form.value.avatar_url,
        location: form.value.location,
        email: form.value.email,
        github_url: form.value.github_url,
        linkedin_url: form.value.linkedin_url,
        website_url: form.value.website_url,
      }),
    })
    if (denied(result.status)) return
    if (!result.ok) {
      error.value = 'Could not save the profile. Check the fields and try again.'
      return
    }
    form.value = { ...emptyForm(), ...result.data }
    saved.value = true
  } catch {
    error.value = 'Could not save the profile.'
  } finally {
    saving.value = false
  }
}
</script>
<style scoped>
.container { max-width: 720px; margin: 0 auto; padding: 24px; }
.muted { color: var(--color-muted); }
.err { color: #dc2626; }
.ok { color: #16a34a; }
.editor { display: flex; flex-direction: column; gap: 12px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
input, textarea {
  padding: 8px 10px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
  color: var(--color-text);
}
textarea { min-height: 120px; }
</style>
