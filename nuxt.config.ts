import tailwindcss from "@tailwindcss/vite"
import Icons from "unplugin-icons/vite"
import { BLOG_FILTER_SCRIPT, COPY_CODE_SCRIPT, readingMinutes } from "./app/utils/blog"
import { publicFileExists } from "./modules/content-validate"
import { THEME_INLINE_SCRIPT } from "./app/utils/theme"
import { CONSENT_INLINE_SCRIPT } from "./app/utils/consent"

// 設計依據：specs/001-site-shell/plan.md、research.md
export default defineNuxtConfig({
  compatibilityDate: "2026-12-11",

  modules: [
    "@nuxtjs/i18n",
    "reka-ui/nuxt",
    "@nuxt/fonts",
    "@nuxtjs/sitemap",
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
  // data-theme 不放在 htmlAttrs，否則 hydration 時會被重設成預設值。
  app: {
    head: {
      title: "Hannah Wang",
      link: [
        { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
        { rel: "icon", href: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
      script: [
        { innerHTML: THEME_INLINE_SCRIPT, tagPosition: "head", tagPriority: "critical" },
        // 008 research R8：繪製前決定要不要顯示 Cookie 同意橫幅
        { innerHTML: CONSENT_INLINE_SCRIPT, tagPosition: "head", tagPriority: "critical" },
        // 004 research R3：篩選連結先隱藏列表，避免閃出未篩選的文章
        { innerHTML: BLOG_FILTER_SCRIPT, tagPosition: "head" },
        // 程式碼區塊的「複製」按鈕（內文不 hydrate，用事件委派）
        { innerHTML: COPY_CODE_SCRIPT, tagPosition: "head" },
      ],
    },
  },

  // Nuxt 4 的 ~ 指向 app/，tokens 放在 repo 根目錄，所以用 ~~
  css: ["~~/assets/css/tokens.css", "~~/assets/css/base.css"],

  vite: {
    // icon build 時轉成 SVG 元件
    plugins: [tailwindcss(), Icons({ compiler: "vue3" })],
  },

  // Node 24 內建 node:sqlite，不必編譯 better-sqlite3
  content: {
    experimental: { sqliteConnector: "native" },
    build: {
      markdown: {
        // 004 FR-6：目錄含 H2、H3（預設只到 H2）
        toc: { depth: 3, searchDepth: 3 },
        // 004 FR-7、research R5：深色是預設，淺色在 base.css 依 data-theme 切換
        highlight: {
          theme: { default: "github-dark-default", light: "github-light-default" },
          langs: ["ts", "js", "vue", "html", "css", "json", "bash", "yaml", "md"],
        },
      },
    },
  },

  hooks: {
    // 004 FR-5、research R4：閱讀時間在建置時算好，存成 readingTime 欄位
    "content:file:afterParse"({ file, content, collection }) {
      // 005 research R7：作品的封面另存了 .jpg 時，用它當分享圖；沒有就不設定（頁面改用全站預設圖）
      if (/^projects_(zh|en)$/.test(collection.name)) {
        const cover = content.cover
        const jpg = `${cover}.jpg`
        const base = process.env.E2E_FIXTURES === "1" ? "tests/fixtures/content" : "content"
        if (typeof cover === "string" && publicFileExists(process.cwd(), base, jpg))
          content.ogImage = jpg
        return
      }
      const m = /^blog_(zh|en)$/.exec(collection.name)
      if (!m || typeof file.body !== "string") return
      content.readingTime = readingMinutes(file.body, m[1] as "zh" | "en")
    },
  },

  runtimeConfig: {
    public: { posthogKey: "", posthogHost: "https://us.i.posthog.com" },
  },

  site: { url: "https://hannahtw.com", name: "Hannah Wang" },
  sitemap: { exclude: ["/__e2e/**", "/en/__e2e/**"], zeroRuntime: true },
  // 建置時產生 OG 圖，部署後沒有伺服器端程式

  typescript: {
    strict: true,
    tsConfig: { compilerOptions: { types: ["unplugin-icons/types/vue"] } },
  },

  // R7：把 error.vue 預先渲染成 404.html（預設只是空殼）
  experimental: {
    prerenderErrorPages: true,
    // 換頁時用 View Transitions API 淡出／淡入（不支援的瀏覽器照常換頁；減少動態效果時 Nuxt 會自動跳過）
    viewTransition: true,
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
