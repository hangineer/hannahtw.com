import tailwindcss from "@tailwindcss/vite"
import { THEME_INLINE_SCRIPT } from "./app/utils/theme"

// 設計依據：specs/001-site-shell/plan.md、research.md
export default defineNuxtConfig({
  compatibilityDate: "2026-12-11",

  modules: [
    "@nuxtjs/i18n",
    "reka-ui/nuxt",
    "@nuxt/fonts",
    "@nuxt/content",
    "@nuxt/eslint",
    "./modules/profile-schema",
    "./modules/site-data",
    "./modules/travel-geo",
    "./modules/content-validate",
    "./modules/travel-map",
    "./modules/e2e-fixtures",
    "./modules/last-updated",
  ],

  // FR-12、research R3：在任何樣式套用前決定主題，避免閃爍。
  // data-theme 不放在 htmlAttrs，否則 hydration 時會被重設成預設值。
  app: {
    head: {
      title: "Hannah Wang",
      script: [{ innerHTML: THEME_INLINE_SCRIPT, tagPosition: "head", tagPriority: "critical" }],
    },
  },

  // Nuxt 4 的 ~ 指向 app/，tokens 放在 repo 根目錄，所以用 ~~
  css: ["~~/assets/css/tokens.css", "~~/assets/css/base.css"],

  vite: {
    plugins: [tailwindcss()],
  },

  // Node 24 內建 node:sqlite，不必編譯 better-sqlite3
  content: {
    experimental: { sqliteConnector: "native" },
  },

  typescript: {
    strict: true,
  },

  // T020：暫時頁面的動態路由（004 起由文章內容產生）
  nitro: {
    prerender: {
      routes: ["/blog/sample", "/en/blog/sample"],
    },
  },

  // R7：把 error.vue 預先渲染成 404.html（預設只是空殼）
  experimental: {
    prerenderErrorPages: true,
  },

  // R6、R6a
  i18n: {
    strategy: "prefix_except_default",
    defaultLocale: "zh-TW",
    locales: [
      { code: "zh-TW", language: "zh-TW", file: "zh-TW.json", name: "中文" },
      { code: "en", language: "en", file: "en.json", name: "English" },
    ],
    restructureDir: ".",
    langDir: "locales",
    baseUrl: "https://hannahtw.com",
    // 007 FR-6、FR-7 自己實作「同意後才記住」，這裡關閉以免寫入 i18n_redirected Cookie
    detectBrowserLanguage: false,
  },

  // R11
  fonts: {
    families: [
      { name: "Inter", provider: "google", weights: [400, 500, 600] },
      { name: "Noto Sans TC", provider: "google", weights: [400, 500, 700] },
      { name: "JetBrains Mono", provider: "google", weights: [400] },
    ],
  },
})
