<script setup lang="ts">
definePageMeta({ layout: false })

const email = ref('')
const password = ref('')
const errorMessage = ref('')
const busy = ref(false)

async function signIn() {
  errorMessage.value = ''
  busy.value = true
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: { email: email.value, password: password.value } })
    await navigateTo('/')
  } catch {
    errorMessage.value = 'Email atau kata sandi salah. Coba lagi.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <div class="login-wrap">
      <NuxtLink class="brand" to="/" aria-label="Kas Bersama">
        <span class="brand-mark" aria-hidden="true">K</span>
        <span>kas<span class="brand-light">bersama</span></span>
      </NuxtLink>

      <section class="login-card">
        <div class="login-icon" aria-hidden="true">↗</div>
        <p class="eyebrow">Senang bertemu kembali</p>
        <h1>Masuk ke kas</h1>
        <p class="login-intro">Kelola catatan kas Anda dengan rapi dan mudah.</p>

        <form class="login-form" @submit.prevent="signIn">
          <label for="email">Email</label>
          <input id="email" v-model="email" type="email" autocomplete="username" placeholder="bendahara@email.com" required>

          <label for="password">Kata sandi</label>
          <input id="password" v-model="password" type="password" autocomplete="current-password" placeholder="Masukkan kata sandi" required>

          <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
          <button class="button button-primary login-submit" type="submit" :disabled="busy">
            {{ busy ? 'Memeriksa…' : 'Masuk' }}
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <p class="login-footnote"><span class="lock-dot" aria-hidden="true">●</span> Ruang kas pribadi bendahara</p>
      </section>
      <p class="login-caption">Pencatatan kas, terasa lebih tertata.</p>
    </div>
  </main>
</template>

<style scoped>
.login-page { min-height: 100vh; display: grid; place-items: center; padding: 40px 20px; background: radial-gradient(circle at 13% 18%, #e7eee2 0, transparent 34%), radial-gradient(circle at 85% 86%, #eee8d9 0, transparent 31%), #f5f5ef; }
.login-wrap { width: min(100%, 430px); }
.brand { display: flex; align-items: center; gap: 10px; width: max-content; margin: 0 auto 26px; font-family: Manrope, sans-serif; font-size: 1.08rem; font-weight: 800; letter-spacing: -.05em; }
.brand-mark { display: grid; width: 34px; height: 34px; place-items: center; border-radius: 11px; color: #fff; background: #2f7657; font-size: 1rem; }
.brand-light { color: #7c897f; font-weight: 500; }
.login-card { padding: 36px; border: 1px solid rgb(227 232 224 / 90%); border-radius: 22px; background: rgb(255 255 255 / 92%); box-shadow: var(--shadow); }
.login-icon { display: grid; width: 42px; height: 42px; margin-bottom: 24px; place-items: center; border-radius: 14px; color: var(--green); background: var(--green-soft); font-size: 1.35rem; font-weight: 700; }
.login-card h1 { margin: 7px 0 6px; font-size: clamp(1.65rem, 7vw, 2rem); letter-spacing: -.055em; }
.login-intro { margin-bottom: 26px; color: var(--muted); font-size: .92rem; line-height: 1.6; }
.login-form { display: grid; gap: 9px; }
.login-form label { margin-top: 5px; font-size: .82rem; font-weight: 700; }
.login-form input { width: 100%; height: 48px; padding: 0 14px; border: 1px solid var(--line); border-radius: 10px; color: var(--ink); background: #fff; }
.login-form input::placeholder { color: #a0aaa4; }
.login-form input:focus { border-color: #76a489; outline: 3px solid rgb(54 121 94 / 12%); }
.button { display: inline-flex; align-items: center; justify-content: center; gap: 12px; min-height: 46px; padding: 0 17px; border: 0; border-radius: 10px; font-weight: 700; }
.button-primary { color: #fff; background: var(--green); }
.button-primary:hover { background: var(--green-dark); }
.button:disabled { cursor: wait; opacity: .7; }
.login-submit { justify-content: space-between; margin-top: 11px; }
.form-error { margin: 3px 0 0; color: #a63e32; font-size: .83rem; }
.login-footnote { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 23px 0 0; color: var(--muted); font-size: .78rem; }
.lock-dot { color: var(--green); font-size: .58rem; }
.login-caption { margin: 19px 0 0; color: #87928a; text-align: center; font-size: .78rem; }
@media (max-width: 480px) { .login-card { padding: 28px 23px; border-radius: 18px; } }
</style>
