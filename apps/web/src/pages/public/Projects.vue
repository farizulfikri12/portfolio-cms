<template>
  <main class="stage">
    <p class="num">01</p>
    <h1>Projects</h1>
    <p class="lede">Published work, listed in order.</p>
    <p v-if="loading" class="muted">Loading…</p>
    <p v-else-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="!projects.length" class="muted">No projects published yet.</p>
    <div v-else class="rows">
      <router-link
        v-for="(project, index) in projects"
        :key="project.id"
        class="row"
        :to="`/projects/${project.slug}`"
      >
        <span class="row-num">{{ pad(index + 1) }}</span>
        <span class="body">
          <img v-if="project.image_url" :src="project.image_url" :alt="project.title" width="160" height="100" />
          <span>
            <span class="title">{{ project.title }}</span>
            <span class="sum">{{ project.summary }}</span>
            <span class="tags">{{ (project.tech_stack || []).join(' · ') }}</span>
          </span>
        </span>
      </router-link>
    </div>
  </main>
</template>
<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../../lib/api'

const projects = ref([])
const loading = ref(true)
const error = ref('')

function pad(n) { return String(n).padStart(2, '0') }

onMounted(async () => {
  try {
    const result = await api('/api/projects')
    if (!result.ok) error.value = 'Could not load projects.'
    projects.value = Array.isArray(result.data) ? result.data : []
  } catch {
    error.value = 'Could not load projects.'
  } finally {
    loading.value = false
  }
})
</script>
<style scoped>
.stage { width: var(--page); margin: 0 auto; padding: 64px 0 24px; }
.num { margin: 0; color: var(--color-primary); letter-spacing: 0.14em; font-size: 12px; }
h1 { margin: 12px 0 0; font-size: clamp(48px, 8vw, 88px); line-height: 0.95; }
.lede, .muted { color: var(--color-muted); }
.error { color: var(--color-danger); }
.rows { margin-top: 40px; }
.row {
  display: grid;
  grid-template-columns: 48px 1fr;
  gap: 16px;
  padding: 28px 0;
  border-top: 1px solid var(--color-border);
  color: inherit;
  text-decoration: none;
}
.row:last-child { border-bottom: 1px solid var(--color-border); }
.row-num { color: var(--color-primary); letter-spacing: 0.08em; }
.body { display: flex; gap: 20px; align-items: center; min-width: 0; }
img { width: 160px; height: 100px; object-fit: cover; flex: none; }
.title, .sum, .tags { display: block; }
.title { font-size: clamp(24px, 3vw, 36px); letter-spacing: var(--track-display); }
.sum, .tags { color: var(--color-muted); margin-top: 6px; }
.row:hover .title { color: var(--color-primary); }
@media (max-width: 700px) {
  .stage { width: calc(100% - 32px); }
  .body { flex-direction: column; align-items: flex-start; }
  img { width: 100%; height: auto; }
}
</style>
