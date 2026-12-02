<template>
  <header class="nav">
    <div class="bar">
      <p class="brand">Admin</p>
      <nav aria-label="Admin">
        <router-link to="/admin">Dashboard</router-link>
        <router-link to="/admin/profile">Profile</router-link>
        <router-link to="/admin/projects">Projects</router-link>
        <router-link to="/admin/skills">Skills</router-link>
        <router-link to="/admin/experience">Experience</router-link>
        <router-link to="/admin/messages">Messages</router-link>
      </nav>
      <button type="button" @click="logout">Log out</button>
    </div>
  </header>
</template>
<script setup>
import { useRouter } from 'vue-router'
import { api } from '../../lib/api'

const router = useRouter()

async function logout() {
  try { await api('/api/auth/logout', { method: 'POST' }) } catch { /* cookie clear is best-effort */ }
  localStorage.removeItem('token')
  localStorage.removeItem('admin')
  router.push('/admin/login')
}
</script>
<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--color-bg);
  border-bottom: 1px solid var(--color-border);
}
.bar {
  max-width: 1120px;
  margin: 0 auto;
  padding: 16px 24px;
  display: flex;
  align-items: center;
  gap: 16px;
}
.brand { margin: 0; font-weight: 600; }
nav { display: flex; gap: 16px; flex: 1; flex-wrap: wrap; }
a { color: var(--color-muted); text-decoration: none; font-weight: 500; }
a.router-link-exact-active { color: var(--color-text); }
a:focus-visible, button:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 3px; }
button {
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 8px 16px;
  cursor: pointer;
}
</style>
