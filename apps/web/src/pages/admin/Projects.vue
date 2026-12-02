<template>
  <main class="container">
    <h1>Projects</h1>
    <p v-if="loading" class="muted">Loading…</p>
    <p v-else-if="error" class="err" role="alert">{{ error }}</p>
    <p v-else-if="!items.length" class="muted">No projects yet.</p>
    <ul v-else class="list">
      <li v-for="item in items" :key="item.id" class="row">
        <div>
          <p class="name">{{ item.title }} <span class="badge">{{ item.status }}</span></p>
          <p class="muted">{{ item.slug }}</p>
          <p class="preview">{{ item.summary }}</p>
        </div>
        <div class="actions">
          <button type="button" @click="startEdit(item)">Edit</button>
          <button type="button" @click="remove(item)">Delete</button>
        </div>
      </li>
    </ul>
    <form class="editor" @submit.prevent="save">
      <h2>{{ form.id ? 'Edit project' : 'New project' }}</h2>
      <label>Title<input v-model="form.title" required minlength="3" maxlength="120" /></label>
      <label>Slug<input v-model="form.slug" required pattern="[a-z0-9-]+" /></label>
      <label>Summary<textarea v-model="form.summary" required minlength="10" maxlength="300"></textarea></label>
      <label>Description<textarea v-model="form.description" required minlength="20"></textarea></label>
      <label>Tech stack<input v-model="form.techText" required placeholder="vue, node" /></label>
      <label>Demo URL<input v-model="form.demo_url" type="url" /></label>
      <label>Repo URL<input v-model="form.repo_url" type="url" /></label>
      <label>Status
        <select v-model="form.status">
          <option value="draft">draft</option>
          <option value="published">published</option>
        </select>
      </label>
      <label>Sort order<input v-model.number="form.sort_order" type="number" min="0" max="100000" /></label>
      <label>Image<input type="file" accept="image/jpeg,image/png,image/webp" @change="onFile" /></label>
      <p v-if="form.image_url" class="muted">Current image: {{ form.image_url }}</p>
      <p v-if="saveError" class="err" role="alert">{{ saveError }}</p>
      <p v-if="saved" class="ok">Saved.</p>
      <div class="actions">
        <BaseButton type="submit" :loading="saving">Save</BaseButton>
        <BaseButton v-if="form.id" type="button" variant="secondary" @click="resetForm">Cancel</BaseButton>
      </div>
    </form>
  </main>
</template>
<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '../../components/ui/BaseButton.vue'
import { api } from '../../lib/api'

const router = useRouter()
const items = ref([])
const loading = ref(true)
const error = ref('')
const saving = ref(false)
const saved = ref(false)
const saveError = ref('')
const file = ref(null)
const form = ref(emptyForm())

function emptyForm() {
  return {
    id: '', title: '', slug: '', summary: '', description: '', techText: '',
    demo_url: '', repo_url: '', status: 'draft', sort_order: 0, image_url: '',
  }
}
function denied(status) {
  if (status !== 401) return false
  router.push('/admin/login')
  return true
}
function resetForm() {
  form.value = emptyForm()
  file.value = null
  saved.value = false
  saveError.value = ''
}
function startEdit(item) {
  saved.value = false
  saveError.value = ''
  file.value = null
  form.value = {
    id: item.id,
    title: item.title,
    slug: item.slug,
    summary: item.summary,
    description: item.description,
    techText: Array.isArray(item.tech_stack) ? item.tech_stack.join(', ') : '',
    demo_url: item.demo_url || '',
    repo_url: item.repo_url || '',
    status: item.status,
    sort_order: item.sort_order,
    image_url: item.image_url || '',
  }
}
function onFile(event) {
  const selected = event.target.files && event.target.files[0]
  file.value = selected || null
}
async function load() {
  loading.value = true
  error.value = ''
  const result = await api('/api/admin/projects')
  loading.value = false
  if (denied(result.status)) return
  if (!result.ok || !Array.isArray(result.data)) {
    error.value = 'Could not load projects.'
    return
  }
  items.value = result.data
}
async function save() {
  saving.value = true
  saved.value = false
  saveError.value = ''
  const tech = form.value.techText.split(',').map((item) => item.trim()).filter(Boolean)
  const payload = {
    title: form.value.title,
    slug: form.value.slug,
    summary: form.value.summary,
    description: form.value.description,
    tech_stack: tech,
    demo_url: form.value.demo_url,
    repo_url: form.value.repo_url,
    status: form.value.status,
    sort_order: Number(form.value.sort_order) || 0,
  }
  const path = form.value.id ? `/api/admin/projects/${form.value.id}` : '/api/admin/projects'
  const method = form.value.id ? 'PUT' : 'POST'
  try {
    const result = await api(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    if (denied(result.status)) return
    if (!result.ok) {
      saveError.value = result.status === 409 ? 'That slug is already used.' : 'Could not save this project. Check the fields and try again.'
      return
    }
    const id = result.data.id
    if (file.value) {
      const body = new FormData()
      body.append('image', file.value)
      const uploaded = await api(`/api/admin/projects/${id}/image`, { method: 'POST', body })
      if (denied(uploaded.status)) return
      if (!uploaded.ok) {
        form.value.id = id
        saveError.value = 'The project was saved, but the image was rejected.'
        await load()
        return
      }
    }
    resetForm()
    saved.value = true
    await load()
  } catch {
    saveError.value = 'Could not save this project.'
  } finally {
    saving.value = false
  }
}
async function remove(item) {
  if (!window.confirm(`Delete ${item.title}?`)) return
  const result = await api(`/api/admin/projects/${item.id}`, { method: 'DELETE' })
  if (denied(result.status)) return
  if (!result.ok) {
    saveError.value = 'Could not delete this project.'
    return
  }
  if (form.value.id === item.id) resetForm()
  await load()
}
onMounted(load)
</script>
<style scoped>
.container { max-width: 1120px; margin: 0 auto; padding: 24px; }
.muted { color: var(--color-muted); }
.err { color: #dc2626; }
.ok { color: #16a34a; }
.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.row { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 16px; padding: 16px; }
.name { margin: 0 0 4px; font-weight: 600; }
.preview { margin: 8px 0 0; }
.badge { font-size: 12px; font-weight: 500; margin-left: 8px; color: var(--color-muted); }
.actions { display: flex; gap: 8px; }
.row button { background: var(--color-surface); color: var(--color-text); border: 1px solid var(--color-border); border-radius: 10px; padding: 8px 16px; cursor: pointer; }
.editor { display: flex; flex-direction: column; gap: 12px; margin-top: 32px; max-width: 640px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
input, textarea, select { padding: 8px 10px; border: 1px solid var(--color-border); border-radius: 8px; background: var(--color-surface); color: var(--color-text); }
textarea { min-height: 90px; }
</style>
