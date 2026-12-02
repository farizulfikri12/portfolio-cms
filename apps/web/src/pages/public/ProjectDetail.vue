<template>
  <main class="stage">
    <p v-if="loading" class="muted">Loading…</p>
    <p v-else-if="error" class="error" role="alert">{{ error }}</p>
    <article v-else>
      <router-link class="back" to="/projects">All projects</router-link>
      <h1>{{ project.title || slug }}</h1>
      <p class="summary">{{ project.summary }}</p>
      <p v-if="tags" class="tags">{{ tags }}</p>
      <img v-if="project.image_url" :src="project.image_url" :alt="project.title || ''" />
      <p class="description">{{ project.description }}</p>
      <p class="links">
        <a v-if="project.demo_url" :href="project.demo_url">Demo</a>
        <a v-if="project.repo_url" :href="project.repo_url">Repository</a>
      </p>
    </article>
  </main>
</template>
<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../../lib/api'

const route = useRoute()
const slug = route.params.slug
const project = ref({})
const loading = ref(true)
const error = ref('')
const tags = computed(() => (project.value.tech_stack || []).join(' · '))

onMounted(async () => {
  try {
    const result = await api(`/api/projects/${slug}`)
    if (!result.ok) throw new Error(result.error?.message || 'Project not found')
    project.value = result.data || {}
  } catch (err) {
    error.value = err.message || 'Could not load project'
  } finally {
    loading.value = false
  }
})
</script>
<style scoped>
.stage { width: min(860px, calc(100% - 48px)); margin: 0 auto; padding: 64px 0 24px; }
.back { color: var(--color-primary); text-decoration: none; letter-spacing: 0.12em; text-transform: uppercase; font-size: 12px; }
h1 { margin: 20px 0 0; font-size: clamp(44px, 7vw, 80px); line-height: 0.95; }
.summary { font-size: 20px; color: var(--color-muted); }
.tags { color: var(--color-primary); letter-spacing: 0.06em; }
img { width: 100%; height: auto; margin: 28px 0; }
.description { font-size: 18px; max-width: 62ch; white-space: pre-wrap; }
.links { display: flex; gap: 18px; }
.links a { color: var(--color-text); }
.muted { color: var(--color-muted); }
.error { color: var(--color-danger); }
@media (max-width: 640px) {
  .stage { width: calc(100% - 32px); }
}
</style>
