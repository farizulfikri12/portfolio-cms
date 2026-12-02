<template>
  <main class="container">
    <h1>Skills</h1>
    <p v-if="loading" class="muted">Loading…</p>
    <p v-else-if="error" class="err" role="alert">{{ error }}</p>
    <p v-else-if="!items.length" class="muted">No skills yet.</p>
    <ul v-else class="list">
      <li v-for="item in items" :key="item.id" class="row">
        <div>
          <p class="name">{{ item.name }}</p>
          <p class="muted">{{ item.category }} · level {{ item.level }} · order {{ item.sort_order }}</p>
        </div>
        <div class="actions">
          <button type="button" @click="startEdit(item)">Edit</button>
          <button type="button" @click="remove(item)">Delete</button>
        </div>
      </li>
    </ul>
    <form class="editor" @submit.prevent="save">
      <h2>{{ form.id ? 'Edit skill' : 'New skill' }}</h2>
      <label>Name<input v-model="form.name" required minlength="2" maxlength="50" /></label>
      <label>Category<input v-model="form.category" required /></label>
      <label>Level
        <select v-model.number="form.level">
          <option v-for="level in 5" :key="level" :value="level">{{ level }}</option>
        </select>
      </label>
      <label>Sort order<input v-model.number="form.sort_order" type="number" min="0" max="100000" /></label>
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
const form = ref(emptyForm())

function emptyForm() {
  return { id: '', name: '', category: '', level: 1, sort_order: 0 }
}
function denied(status) {
  if (status !== 401) return false
  router.push('/admin/login')
  return true
}
function resetForm() {
  form.value = emptyForm()
  saved.value = false
  saveError.value = ''
}
function startEdit(item) {
  saved.value = false
  saveError.value = ''
  form.value = { id: item.id, name: item.name, category: item.category, level: item.level, sort_order: item.sort_order }
}
async function load() {
  loading.value = true
  error.value = ''
  const result = await api('/api/admin/skills')
  loading.value = false
  if (denied(result.status)) return
  if (!result.ok || !Array.isArray(result.data)) {
    error.value = 'Could not load skills.'
    return
  }
  items.value = result.data
}
async function save() {
  saving.value = true
  saved.value = false
  saveError.value = ''
  const payload = { name: form.value.name, category: form.value.category, level: Number(form.value.level), sort_order: Number(form.value.sort_order) || 0 }
  const path = form.value.id ? `/api/admin/skills/${form.value.id}` : '/api/admin/skills'
  const method = form.value.id ? 'PUT' : 'POST'
  try {
    const result = await api(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    if (denied(result.status)) return
    if (!result.ok) {
      saveError.value = 'Could not save this skill. Check the fields and try again.'
      return
    }
    saved.value = true
    resetForm()
    saved.value = true
    await load()
  } catch {
    saveError.value = 'Could not save this skill.'
  } finally {
    saving.value = false
  }
}
async function remove(item) {
  if (!window.confirm(`Delete ${item.name}?`)) return
  const result = await api(`/api/admin/skills/${item.id}`, { method: 'DELETE' })
  if (denied(result.status)) return
  if (!result.ok) {
    saveError.value = 'Could not delete this skill.'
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
.row { display: flex; justify-content: space-between; gap: 16px; align-items: center; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 16px; padding: 16px; }
.name { margin: 0 0 4px; font-weight: 600; }
.actions { display: flex; gap: 8px; }
.row button { background: var(--color-surface); color: var(--color-text); border: 1px solid var(--color-border); border-radius: 10px; padding: 8px 16px; cursor: pointer; }
.editor { display: flex; flex-direction: column; gap: 12px; margin-top: 32px; max-width: 640px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
input, select { padding: 8px 10px; border: 1px solid var(--color-border); border-radius: 8px; background: var(--color-surface); color: var(--color-text); }
</style>
