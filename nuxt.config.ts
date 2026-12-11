import { resolve } from 'node:path'

const receiptUploadDirectory = resolve(process.env.NUXT_UPLOAD_DIR ?? './.data/receipts')

export default defineNuxtConfig({
  compatibilityDate: '2026-12-07',
  devtools: { enabled: true },
  modules: ['nuxt-auth-utils'],
  auth: { loadStrategy: 'none' },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    databaseUrl: process.env.NUXT_DATABASE_URL ?? process.env.DATABASE_URL ?? '',
    uploadDir: process.env.NUXT_UPLOAD_DIR ?? './.data/receipts',
  },
  vite: {
    server: { fs: { deny: [`${receiptUploadDirectory}/**`] } },
  },
  app: {
    head: {
      title: 'Kas Bersama',
      meta: [
        { name: 'description', content: 'Pencatatan uang kas masuk dan keluar.' },
        { name: 'theme-color', content: '#f4f5ef' },
      ],
    },
  },
  routeRules: {
    '/share/**': {
      headers: {
        'cache-control': 'private, no-store',
        'referrer-policy': 'no-referrer',
        'x-robots-tag': 'noindex, nofollow',
      },
    },
  },
})
