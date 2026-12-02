<template>
  <div class="shell">
    <AppHeader v-if="!isAdmin" />
    <AdminNav v-else-if="route.name !== 'AdminLogin'" />
    <div id="content" class="page">
      <router-view />
    </div>
    <AppFooter v-if="!isAdmin" />
  </div>
</template>
<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './components/layout/AppHeader.vue'
import AppFooter from './components/layout/AppFooter.vue'
import AdminNav from './components/layout/AdminNav.vue'

const route = useRoute()
const isAdmin = computed(() => route.path.startsWith('/admin'))
</script>
<style>
.shell { min-height: 100vh; display: flex; flex-direction: column; }
.page { flex: 1; }
</style>
