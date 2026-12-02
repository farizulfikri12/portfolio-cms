<template>
  <main class="container">
    <h1>Messages</h1>
    <p v-if="loading" class="muted">Loading…</p>
    <p v-else-if="error" class="err" role="alert">{{ error }}</p>
    <p v-else-if="!messages.length" class="muted">No messages yet.</p>
    <template v-else>
      <ul class="list">
        <li v-for="item in messages" :key="item.id" class="row">
          <div>
            <p class="name">{{ item.name }} <span class="badge" :data-read="item.is_read">{{ item.is_read ? 'Read' : 'Unread' }}</span></p>
            <p class="muted">{{ item.email }} · {{ item.subject || 'No subject' }}</p>
            <p class="preview">{{ item.message }}</p>
            <p class="muted">{{ formatDate(item.created_at) }}</p>
          </div>
          <button type="button" @click="startEdit(item)">Edit</button>
        </li>
      </ul>
      <nav class="pager" aria-label="Message pages">
        <button type="button" :disabled="page === 1 || loading" @click="go(page - 1)">Previous</button>
        <p>Page {{ page }} of {{ totalPages }}</p>
        <button type="button" :disabled="page === totalPages || loading" @click="go(page + 1)">Next</button>
      </nav>
    </template>

    <form v-if="draft" class="editor" @submit.prevent="save">
      <h2>Edit message</h2>
      <label>Name<input v-model="draft.name" required minlength="2" maxlength="100" /></label>
      <label>Email<input v-model="draft.email" type="email" required /></label>
      <label>Subject<input v-model="draft.subject" maxlength="150" /></label>
      <label>Message<textarea v-model="draft.message" required minlength="10" maxlength="2000"></textarea></label>
      <label class="check"><input v-model="draft.is_read" type="checkbox" /> Mark as read</label>
      <p v-if="saveError" class="err" role="alert">{{ saveError }}</p>
      <p v-if="saved" class="ok">Saved.</p>
      <div class="actions">
        <BaseButton type="submit" :loading="saving">Save</BaseButton>
        <BaseButton type="button" variant="secondary" @click="draft = null">Cancel</BaseButton>
      </div>
    </form>
  </main>
</template>
<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '../../components/ui/BaseButton.vue'
import { api } from '../../lib/api'

const pageSize = 10
const router = useRouter()
const messages = ref([])
const total = ref(0)
const loading = ref(true)
const error = ref('')
const page = ref(1)
const draft = ref(null)
const saving = ref(false)
const saveError = ref('')
const saved = ref(false)

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function startEdit(item) {
  saved.value = false
  saveError.value = ''
  draft.value = {
    id: item.id,
    name: item.name,
    email: item.email,
    subject: item.subject || '',
    message: item.message,
    is_read: !!item.is_read,
  }
}

function go(next) {
  if (next < 1 || next > totalPages.value || next === page.value) return
  page.value = next
  load()
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await api(`/api/admin/messages?page=${page.value}&limit=${pageSize}`)
    if (result.status === 401) {
      router.push('/admin/login')
      return
    }
    if (!result.ok) {
      error.value = result.error?.message || 'Could not load messages.'
      return
    }
    const payload = result.data && Array.isArray(result.data.items) ? result.data : { items: [], total: 0 }
    messages.value = payload.items
    total.value = Number(payload.total) || 0
    if (page.value > totalPages.value) {
      page.value = totalPages.value
      return load()
    }
  } catch {
    error.value = 'Could not load messages.'
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  saveError.value = ''
  saved.value = false
  try {
    const result = await api(`/api/admin/messages/${draft.value.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: draft.value.name,
        email: draft.value.email,
        subject: draft.value.subject,
        message: draft.value.message,
        is_read: draft.value.is_read,
      }),
    })
    if (result.status === 401) {
      router.push('/admin/login')
      return
    }
    if (!result.ok) {
      saveError.value = 'Could not save this message. Check the fields and try again.'
      return
    }
    const index = messages.value.findIndex((item) => item.id === draft.value.id)
    if (index >= 0) messages.value[index] = result.data
    saved.value = true
  } catch {
    saveError.value = 'Could not save this message.'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
<style scoped>
.container { max-width: 1120px; margin: 0 auto; padding: 24px; }
.muted { color: var(--color-muted); }
.err { color: #dc2626; }
.ok { color: #16a34a; }
.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 16px;
  padding: 16px;
}
.name { margin: 0 0 4px; font-weight: 600; }
.preview { margin: 8px 0; white-space: pre-wrap; }
.badge { font-size: 12px; font-weight: 500; margin-left: 8px; color: #d97706; }
.badge[data-read="true"] { color: var(--color-muted); }
.row button, .pager button {
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 8px 16px;
  cursor: pointer;
}
.row button:focus-visible, .pager button:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }
.pager button:disabled { opacity: 0.5; cursor: not-allowed; }
.pager { display: flex; align-items: center; gap: 12px; margin-top: 16px; }
.editor { display: flex; flex-direction: column; gap: 12px; margin-top: 32px; max-width: 640px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
.check { flex-direction: row; align-items: center; }
input, textarea {
  padding: 8px 10px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
  color: var(--color-text);
}
.actions { display: flex; gap: 12px; }
</style>
