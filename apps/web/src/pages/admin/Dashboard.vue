<template>
  <main class="container">
    <h1>Dashboard</h1>
    <div class="grid">
      <router-link class="card" to="/admin/projects"><h3>Projects</h3><p>{{ counts.projects }}</p></router-link>
      <router-link class="card" to="/admin/skills"><h3>Skills</h3><p>{{ counts.skills }}</p></router-link>
      <router-link class="card" to="/admin/experience"><h3>Experience</h3><p>{{ counts.experience }}</p></router-link>
      <router-link class="card" to="/admin/messages"><h3>Unread Messages</h3><p>{{ counts.messages }}</p></router-link>
    </div>
  </main>
</template>
<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../../lib/api'

const counts = ref({ projects: 0, skills: 0, experience: 0, messages: 0 })

onMounted(async () => {
  const dashboard = await api('/api/admin/dashboard')
  if (!dashboard.ok || !dashboard.data) return
  counts.value = {
    projects: Number(dashboard.data.projects) || 0,
    skills: Number(dashboard.data.skills) || 0,
    experience: Number(dashboard.data.experience) || 0,
    messages: Number(dashboard.data.unreadMessages) || 0,
  }
})
</script>
<style scoped>
.container { max-width:1120px; margin:0 auto; padding:24px; }
.grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:16px; }
.card { display:block; background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; padding:16px; color:inherit; text-decoration:none; }
a.card:focus-visible { outline:2px solid var(--color-primary); outline-offset:3px; }
</style>
