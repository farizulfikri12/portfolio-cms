import { createRouter, createWebHistory } from 'vue-router'
import Home from '../pages/public/Home.vue'
import { api } from '../lib/api'

const routes = [
  { path: '/', name: 'Home', component: Home },
  { path: '/projects', name: 'Projects', component: () => import('../pages/public/Projects.vue') },
  { path: '/projects/:slug', name: 'ProjectDetail', component: () => import('../pages/public/ProjectDetail.vue') },
  { path: '/contact', name: 'Contact', component: () => import('../pages/public/Contact.vue') },
  { path: '/admin/login', name: 'AdminLogin', component: () => import('../pages/admin/Login.vue') },
  { path: '/admin', name: 'AdminDashboard', component: () => import('../pages/admin/Dashboard.vue'), meta: { requiresAuth: true } },
  { path: '/admin/profile', name: 'AdminProfile', component: () => import('../pages/admin/Profile.vue'), meta: { requiresAuth: true } },
  { path: '/admin/projects', name: 'AdminProjects', component: () => import('../pages/admin/Projects.vue'), meta: { requiresAuth: true } },
  { path: '/admin/skills', name: 'AdminSkills', component: () => import('../pages/admin/Skills.vue'), meta: { requiresAuth: true } },
  { path: '/admin/experience', name: 'AdminExperience', component: () => import('../pages/admin/Experience.vue'), meta: { requiresAuth: true } },
  { path: '/admin/messages', name: 'AdminMessages', component: () => import('../pages/admin/Messages.vue'), meta: { requiresAuth: true } }
]

const router = createRouter({ history: createWebHistory(), routes })
router.beforeEach(async (to) => {
  localStorage.removeItem('token')
  localStorage.removeItem('admin')
  if (!to.meta.requiresAuth) return true
  try {
    const me = await api('/api/auth/me')
    if (!me.ok) return { name: 'AdminLogin' }
  } catch {
    return { name: 'AdminLogin' }
  }
  return true
})
export default router