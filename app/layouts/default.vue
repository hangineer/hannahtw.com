<template>
  <div class="flex min-h-screen flex-col">
    <a href="#main" class="skip-link" data-print-hide>{{ t("nav.skipToContent") }}</a>
    <header class="[view-transition-name:site-header]" data-print-hide>
      <AppHeader />
    </header>
    <main id="main" class="flex-1">
      <slot />
    </main>
    <footer data-print-hide>
      <AppFooter />
    </footer>
    <CookieConsent />
  </div>
</template>

<script setup lang="ts">
import { ogImageUrl } from "../utils/blog"
// contracts §1、§1a；research R6a：lang、hreflang、canonical 由 layout 統一輸出
const { t } = useI18n()
const head = useLocaleHead()
const { locales, defaultLocale } = useI18n()
const alternate = useAlternatePath()
const siteUrl = useSiteConfig().url

const hreflangCode = (h: string) =>
  h === "x-default"
    ? defaultLocale
    : locales.value.find((l) => l.language === h || l.language?.startsWith(`${h}-`))?.code
/** 007 research R6：頁面覆寫了另一語系的對應頁時，hreflang 也跟著改 */
const links = computed(() =>
  (head.value.link || []).map((l) => {
    const code = "hreflang" in l && l.hreflang ? hreflangCode(l.hreflang) : undefined
    if (!code || !l.href) return l
    const href = alternate.alternatePathFor(code, "")
    return href ? { ...l, href: `${siteUrl}${href === "/" ? "" : href}` } : l
  }),
)
useHead(() => ({
  // 各頁用 useHead({ title }) 設定自己的標題；沒設定時就是「Hannah Wang」
  titleTemplate: (title?: string) =>
    title && title !== "Hannah Wang" ? `${title} · Hannah Wang` : "Hannah Wang",
  htmlAttrs: { lang: head.value.htmlAttrs.lang },
  link: links.value,
  meta: [...(head.value.meta || [])],
}))
// 各頁可用 useSeoMeta({ description, ogImage }) 覆寫；沒設定時用全站預設（Lighthouse SEO；004 FR-9）
const site = useSiteConfig()
useSeoMeta({
  description: () => t("site.description"),
  ogImage: ogImageUrl(site.url),
  twitterCard: "summary_large_image",
})
</script>
