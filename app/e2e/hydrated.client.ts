// 測試專用：Vue 接手頁面（hydration）後，在 <html> 加上 data-hydrated="true"，
// 讓 E2E 測試知道什麼時候可以開始點擊。只有跑 E2E 測試時才會載入（由 modules/e2e-fixtures.ts 加入）。
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook("app:suspense:resolve", () => {
    document.documentElement.dataset.hydrated = "true"
  })
})
