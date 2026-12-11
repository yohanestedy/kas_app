<script setup lang="ts">
defineProps<{ label: string; value: string; tone?: 'green' | 'orange' | 'plain'; caption?: string; icon: string }>()
</script>

<template>
  <article class="metric-card" :class="`tone-${tone || 'plain'}`">
    <div class="metric-top"><span>{{ label }}</span><span class="metric-icon" aria-hidden="true">{{ icon }}</span></div>
    <strong>{{ value }}</strong>
    <p>{{ caption || 'Dari catatan transaksi kas' }}</p>
  </article>
</template>

<style scoped>
.metric-card { min-width: 0; padding: 20px; border: 1px solid var(--line); border-radius: 15px; background: #fff; }
.metric-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; color: #78857d; font-size: .79rem; font-weight: 600; }
.metric-icon { display: grid; width: 31px; height: 31px; place-items: center; border-radius: 10px; color: var(--green); background: #f0f6f0; font-size: 1.1rem; }
.metric-card strong { display: block; margin: 16px 0 6px; overflow-wrap: anywhere; font-family: Manrope, sans-serif; font-size: clamp(1.25rem, 3vw, 1.75rem); letter-spacing: -.055em; }
.metric-card p { margin: 0; color: #9aa39d; font-size: .74rem; }
.tone-green { background: #f4faf5; border-color: #e0ece2; }
.tone-green .metric-icon { color: var(--green-dark); background: #e3f1e6; }
.tone-orange .metric-icon { color: var(--orange); background: var(--orange-soft); }
</style>
