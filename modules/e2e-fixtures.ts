// 有些驗收情境需要「0 篇文章」「近況只有 1 筆、0 筆」「0 個精選作品」等資料，
// 但同一次建置只能有一份資料（其他測試需要 3 篇以上的文章、3 筆近況、4 個精選作品），
// 所以另外做幾個測試頁 /__e2e/home/…、/__e2e/about/…、/__e2e/travel/…、/__e2e/projects/…，用同樣的元件搭配不同資料來測。
// 另外加一個小 plugin，在 Vue 接手頁面後標記 <html data-hydrated="true">，讓測試知道何時可以點擊。
// 只有跑 E2E 測試時（E2E_FIXTURES=1）才會加入；正式網站不會有這些頁面和 plugin。
import { resolve } from "node:path"
import { addPlugin, defineNuxtModule, extendPages } from "@nuxt/kit"

export const E2E_VARIANTS = {
  home: [
    "now-single",
    "now-empty",
    "posts-empty",
    "posts-two",
    "services-no-proofs",
    "services-long",
  ],
  about: [
    "projects-two",
    "projects-empty",
    "writing-empty",
    "talks-empty",
    "community-volunteer-only",
    "community-empty",
  ],
  travel: ["empty", "multi"],
  projects: ["empty"],
} as const

const PAGES = {
  home: "app/e2e/HomeVariant.vue",
  about: "app/e2e/AboutVariant.vue",
  travel: "app/e2e/TravelVariant.vue",
  projects: "app/e2e/ProjectsVariant.vue",
}

export default defineNuxtModule({
  meta: { name: "e2e-fixtures" },
  setup(_options, nuxt) {
    if (process.env.E2E_FIXTURES !== "1") return
    const root = nuxt.options.rootDir

    addPlugin(resolve(root, "app/e2e/hydrated.client.ts"))

    // 測試用圖片（例如 005-AC13 的封面 jpg）只在 E2E 建置時加進網站
    nuxt.options.nitro.publicAssets ??= []
    nuxt.options.nitro.publicAssets.push({ dir: resolve(root, "tests/fixtures/public"), maxAge: 0 })

    extendPages((pages) => {
      for (const [name, file] of Object.entries(PAGES))
        pages.push({
          name: `e2e-${name}-variant`,
          path: `/__e2e/${name}/:variant`,
          file: resolve(root, file),
        })
    })

    nuxt.options.nitro.prerender ??= {}
    nuxt.options.nitro.prerender.routes ??= []
    for (const [name, variants] of Object.entries(E2E_VARIANTS))
      nuxt.options.nitro.prerender.routes.push(...variants.map((v) => `/__e2e/${name}/${v}`))
  },
})
