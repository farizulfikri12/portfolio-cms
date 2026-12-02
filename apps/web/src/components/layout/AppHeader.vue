<template>
  <header class="header">
    <a class="skip" href="#content">Skip to content</a>
    <div class="bar">
      <router-link to="/" class="brand">{{ brand }}</router-link>
      <nav aria-label="Primary">
        <router-link to="/">Home</router-link>
        <router-link to="/projects">Projects</router-link>
        <router-link to="/contact">Contact</router-link>
      </nav>
    </div>
  </header>
</template>
<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../../lib/api'

const brand = ref('Portfolio')

onMounted(async () => {
  try {
    const result = await api('/api/profile')
    if (result.data?.full_name) brand.value = result.data.full_name
  } catch {
    brand.value = 'Portfolio'
  }
})
</script>
<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--color-header);
}
.skip {
  position: absolute;
  left: 16px;
  top: -40px;
  background: var(--color-primary);
  color: var(--color-primary-ink);
  padding: 8px 12px;
  text-decoration: none;
}
.skip:focus { top: 8px; }
.bar {
  width: var(--page);
  margin: 0 auto;
  min-height: 76px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}
.brand {
  color: var(--color-text);
  font-size: 13px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  text-decoration: none;
}
nav { display: flex; flex-wrap: wrap; gap: 22px; }
nav a {
  color: var(--color-muted);
  text-decoration: none;
  font-size: 13px;
  letter-spacing: 0.04em;
}
nav a.router-link-active,
nav a:hover { color: var(--color-text); }
@media (max-width: 640px) {
  .bar { width: calc(100% - 32px); min-height: 64px; }
}
</style>
