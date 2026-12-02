<template>
  <footer class="footer">
    <div class="bar">
      <p class="mark">Portfolio</p>
      <nav aria-label="Footer">
        <router-link to="/projects">Projects</router-link>
        <router-link to="/contact">Contact</router-link>
      </nav>
    </div>
  </footer>
</template>
<style scoped>
.footer { border-top: 1px solid var(--color-border); margin-top: 80px; }
.bar {
  width: var(--page);
  margin: 0 auto;
  padding: 28px 0 40px;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  color: var(--color-muted);
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.mark { margin: 0; }
nav { display: flex; gap: 18px; }
a { color: var(--color-muted); text-decoration: none; }
a:hover { color: var(--color-text); }
@media (max-width: 640px) {
  .bar { width: calc(100% - 32px); flex-direction: column; }
}
</style>
