<template>
  <main class="stage">
    <section class="hero">
      <div class="copy">
        <p v-if="loading" class="status">Loading…</p>
        <p v-else-if="error" class="status error" role="alert">{{ error }}</p>
        <template v-else>
          <p class="eyebrow">{{ profile.title || 'Portfolio' }}</p>
          <h1>{{ profile.full_name || 'Portfolio Owner' }}</h1>
          <p class="lede">{{ profile.bio || 'The profile bio will show here after it is saved in the admin.' }}</p>
          <p v-if="meta" class="meta">{{ meta }}</p>
        </template>
        <div class="cta">
          <BaseButton to="/projects">View projects</BaseButton>
          <BaseButton to="/contact" variant="secondary">Contact</BaseButton>
        </div>
      </div>
      <div class="mark" aria-hidden="true">
        <span class="plane sage"></span>
        <span class="plane ink"></span>
        <span class="plane peach"></span>
        <span class="plane deep"></span>
        <span class="plane paper"></span>
        <span class="plane moss"></span>
      </div>
    </section>

    <section class="band" aria-labelledby="work-title">
      <header class="band-head">
        <p class="num">01</p>
        <div>
          <h2 id="work-title">Selected work</h2>
          <p class="band-note">Published projects, one line each.</p>
        </div>
      </header>
      <p v-if="loading" class="status">Loading…</p>
      <p v-else-if="!projects.length" class="empty">No projects yet.</p>
      <div v-else class="rows">
        <router-link
          v-for="(project, index) in projects"
          :key="project.id"
          class="row"
          :to="`/projects/${project.slug}`"
        >
          <span class="row-num">{{ pad(index + 1) }}</span>
          <span class="row-main">
            <span class="row-title">{{ project.title }}</span>
            <span class="row-sum">{{ project.summary }}</span>
          </span>
          <span class="row-meta">{{ stack(project) }}</span>
        </router-link>
      </div>
    </section>

    <section class="band" aria-labelledby="skills-title">
      <header class="band-head">
        <p class="num">02</p>
        <div>
          <h2 id="skills-title">Skills</h2>
          <p class="band-note">What is listed on the profile.</p>
        </div>
      </header>
      <p v-if="!loading && !skills.length" class="empty">No skills yet.</p>
      <ul v-else class="chips">
        <li v-for="skill in skills" :key="skill.id">
          <span>{{ skill.name }}</span>
          <small>{{ skill.category }}</small>
        </li>
      </ul>
    </section>

    <section class="band" aria-labelledby="path-title">
      <header class="band-head">
        <p class="num">03</p>
        <div>
          <h2 id="path-title">Experience</h2>
          <p class="band-note">Roles, in order.</p>
        </div>
      </header>
      <p v-if="!loading && !experience.length" class="empty">No experience yet.</p>
      <div v-else class="rows">
        <article v-for="(item, index) in experience" :key="item.id" class="row static">
          <span class="row-num">{{ pad(index + 1) }}</span>
          <span class="row-main">
            <span class="row-title">{{ item.role }}</span>
            <span class="row-sum">{{ item.company }}<template v-if="item.description"> — {{ item.description }}</template></span>
          </span>
          <span class="row-meta">{{ dates(item) }}</span>
        </article>
      </div>
    </section>

    <section class="closer">
      <p class="num">04</p>
      <h2>Start a conversation.</h2>
      <BaseButton to="/contact">Contact</BaseButton>
    </section>
  </main>
</template>
<script setup>
import { computed, onMounted, ref } from 'vue'
import BaseButton from '../../components/ui/BaseButton.vue'
import { api } from '../../lib/api'

const profile = ref({})
const projects = ref([])
const skills = ref([])
const experience = ref([])
const loading = ref(true)
const error = ref('')

const meta = computed(() => [profile.value.location, profile.value.email].filter(Boolean).join('  ·  '))

function pad(n) {
  return String(n).padStart(2, '0')
}
function stack(project) {
  return (project.tech_stack || []).slice(0, 3).join(' · ')
}
function dates(item) {
  const start = String(item.start_date || '').slice(0, 7)
  const end = item.end_date ? String(item.end_date).slice(0, 7) : 'Now'
  return [start, end].filter(Boolean).join(' — ')
}

onMounted(async () => {
  try {
    const [profileResult, projectResult, skillResult, experienceResult] = await Promise.all([
      api('/api/profile'),
      api('/api/projects'),
      api('/api/skills'),
      api('/api/experience'),
    ])
    if (!profileResult.ok || !projectResult.ok) error.value = 'Could not load the portfolio.'
    profile.value = profileResult.data || {}
    projects.value = (Array.isArray(projectResult.data) ? projectResult.data : []).slice(0, 6)
    skills.value = Array.isArray(skillResult.data) ? skillResult.data : []
    experience.value = Array.isArray(experienceResult.data) ? experienceResult.data : []
  } catch {
    error.value = 'Could not load the portfolio.'
  } finally {
    loading.value = false
  }
})
</script>
<style scoped>
.stage { width: var(--page); margin: 0 auto; padding-bottom: 24px; }
.hero {
  min-height: calc(100vh - 76px);
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(240px, 0.7fr);
  gap: 48px;
  align-items: end;
  padding: 64px 0 72px;
}
.eyebrow, .num, .meta, .band-note, .row-num, .row-meta, .chips small {
  color: var(--color-primary);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-size: 12px;
}
.eyebrow { margin: 0 0 16px; }
h1 {
  margin: 0;
  font-size: clamp(48px, 7vw, 88px);
  line-height: 0.95;
  max-width: 12ch;
}
.lede { max-width: 42ch; font-size: 18px; color: var(--color-muted); margin: 24px 0 0; }
.meta { margin: 16px 0 0; }
.cta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 32px; }
.status, .empty { color: var(--color-muted); }
.error { color: var(--color-danger); }
.mark {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  align-self: center;
}
.plane { display: block; height: 108px; transform: skewY(-8deg); }
.sage { background: var(--color-sage); }
.ink { background: #213c2c; }
.peach { background: var(--color-primary); }
.deep { background: #142820; }
.paper { background: var(--color-paper); }
.moss { background: #2f5340; }
.band { padding: 72px 0; border-top: 1px solid var(--color-border); }
.band-head { display: flex; gap: 24px; align-items: baseline; margin-bottom: 28px; }
.band-head h2 { margin: 0; font-size: clamp(36px, 5vw, 60px); line-height: 1; }
.band-note { margin: 8px 0 0; text-transform: none; letter-spacing: 0; font-size: 15px; color: var(--color-muted); }
.rows { display: flex; flex-direction: column; }
.row {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) minmax(120px, 220px);
  gap: 16px;
  align-items: baseline;
  padding: 22px 0;
  border-top: 1px solid var(--color-border);
  color: inherit;
  text-decoration: none;
}
.row:last-child { border-bottom: 1px solid var(--color-border); }
.row:hover .row-title { color: var(--color-primary); }
.row-main { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.row-title { font-size: clamp(22px, 3vw, 32px); letter-spacing: var(--track-display); }
.row-sum, .row-meta { color: var(--color-muted); }
.row-meta { text-align: right; text-transform: none; letter-spacing: 0; font-size: 14px; }
.chips { list-style: none; display: flex; flex-wrap: wrap; gap: 10px; margin: 0; padding: 0; }
.chips li {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 140px;
  padding: 16px 18px;
  background: var(--color-sage);
  color: var(--color-primary-ink);
}
.chips small { color: #3d5344; }
.closer { padding: 72px 0 24px; border-top: 1px solid var(--color-border); }
.closer h2 { margin: 12px 0 24px; font-size: clamp(40px, 6vw, 72px); line-height: 0.95; }
@media (max-width: 800px) {
  .stage { width: calc(100% - 32px); }
  .hero { grid-template-columns: 1fr; min-height: auto; padding-top: 40px; }
  .row { grid-template-columns: 36px 1fr; }
  .row-meta { grid-column: 2; text-align: left; }
}
</style>
