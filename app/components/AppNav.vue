<script setup lang="ts">
const route = useRoute()
const session = useUserSession()
const navItems = [
  { label: 'Ringkasan', to: '/' },
  { label: 'Transaksi', to: '/transactions' },
  { label: 'Personil', to: '/personnel' },
  { label: 'Bagikan', to: '/sharing' },
]

async function signOut() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await session.clear()
  await navigateTo('/login')
}
</script>

<template>
  <header class="topbar">
    <div class="topbar-inner page-shell">
      <NuxtLink class="brand" to="/" aria-label="Kas Bersama">
        <span class="brand-mark" aria-hidden="true">K</span>
        <span>kas<span class="brand-light">bersama</span></span>
      </NuxtLink>
      <nav class="main-nav" aria-label="Navigasi utama">
        <NuxtLink v-for="item in navItems" :key="item.to" :to="item.to" :class="{ active: route.path === item.to || (item.to !== '/' && route.path.startsWith(item.to)) }">
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="user-menu">
        <span class="avatar" aria-hidden="true">{{ session.user.value?.email?.slice(0, 1).toUpperCase() || 'B' }}</span>
        <button type="button" class="signout" @click="signOut">Keluar</button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.topbar { position: sticky; z-index: 10; top: 0; border-bottom: 1px solid rgb(227 232 224 / 88%); background: rgb(255 255 255 / 91%); backdrop-filter: blur(16px); }
.topbar-inner { display: flex; align-items: center; min-height: 74px; gap: 38px; }
.brand { display: inline-flex; align-items: center; gap: 9px; flex: 0 0 auto; font-family: Manrope, sans-serif; font-size: 1rem; font-weight: 800; letter-spacing: -.05em; }
.brand-mark { display: grid; width: 32px; height: 32px; place-items: center; border-radius: 10px; color: #fff; background: var(--green); font-size: .9rem; }
.brand-light { color: #7b887f; font-weight: 500; }
.main-nav { display: flex; align-items: center; gap: 5px; flex: 1; }
.main-nav a { padding: 9px 13px; border-radius: 9px; color: #6d7b72; font-size: .84rem; font-weight: 600; }
.main-nav a:hover { color: var(--ink); background: #f5f7f2; }
.main-nav a.active { color: var(--green-dark); background: var(--green-soft); }
.user-menu { display: flex; align-items: center; gap: 9px; }
.avatar { display: grid; width: 31px; height: 31px; place-items: center; border: 1px solid #d9e6dc; border-radius: 50%; color: var(--green-dark); background: #eef5ee; font-size: .76rem; font-weight: 700; }
.signout { padding: 7px 9px; border: 0; border-radius: 8px; color: #718078; background: transparent; font-size: .82rem; font-weight: 600; }
.signout:hover { color: var(--orange); background: var(--orange-soft); }
@media (max-width: 760px) {
  .topbar-inner { min-height: 68px; flex-wrap: wrap; justify-content: space-between; gap: 0; padding-top: 10px; }
  .main-nav { order: 2; width: 100%; overflow-x: auto; padding: 8px 0 10px; }
  .main-nav a { flex: 0 0 auto; padding: 8px 11px; font-size: .8rem; }
  .user-menu { margin-left: auto; }
}
</style>
