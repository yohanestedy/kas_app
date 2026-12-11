<template>
  <div class="app-frame">
    <AppNav />
    <main class="page-shell app-main">
      <slot />
    </main>
    <footer class="app-footer page-shell">Kas Bersama <span>·</span> Catatan yang rapi, kas yang jelas.</footer>
  </div>
</template>

<style scoped>
.app-frame { min-height: 100vh; }
.app-main { padding-top: 42px; padding-bottom: 50px; }
.app-footer { padding-top: 18px; padding-bottom: 28px; border-top: 1px solid var(--line); color: #909a93; font-size: .76rem; }
.app-footer span { padding: 0 5px; }
@media (max-width: 640px) { .app-main { padding-top: 28px; padding-bottom: 34px; } }
</style>
