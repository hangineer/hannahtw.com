// 延遲載入的元件（Lazy… + hydrate-never／hydrate-on-visible）在第一次載入時不用下載 JS，
import { LazyContentRenderer, LazyFeaturedProjects, LazyServicesSection } from "#components"

type AsyncLoadable = { __asyncLoader?: () => Promise<unknown> }

export default defineNuxtPlugin(() => {
  onNuxtReady(() => {
    for (const c of [LazyContentRenderer, LazyFeaturedProjects, LazyServicesSection]) {
      ;(c as AsyncLoadable).__asyncLoader?.().catch(() => {})
    }
  })
})
