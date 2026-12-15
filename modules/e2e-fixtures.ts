// 有些驗收情境需要「0 篇文章」或「泡泡只有 1 筆、0 筆」，
// 但首頁同一次建置只能有一份資料（其他測試需要 3 篇以上的文章、3 筆近況），
// 所以另外做幾個測試頁 /__e2e/home/…，用同樣的元件搭配不同資料來測。
// 只有跑 E2E 測試時（E2E_FIXTURES=1）才會加入；正式網站不會有這些頁面。
import { resolve } from "node:path"
import { defineNuxtModule, extendPages } from "@nuxt/kit"

export const E2E_VARIANTS = ["now-single", "now-empty", "posts-empty"] as const

export default defineNuxtModule({
  meta: { name: "e2e-fixtures" },
  setup(_options, nuxt) {
    if (process.env.E2E_FIXTURES !== "1") return

    extendPages((pages) => {
      pages.push({
        name: "e2e-home-variant",
        path: "/__e2e/home/:variant",
        file: resolve(nuxt.options.rootDir, "app/e2e/HomeVariant.vue"),
      })
    })

    nuxt.options.nitro.prerender ??= {}
    nuxt.options.nitro.prerender.routes ??= []
    nuxt.options.nitro.prerender.routes.push(...E2E_VARIANTS.map((v) => `/__e2e/home/${v}`))
  },
})
