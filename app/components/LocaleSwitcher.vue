<template>
  <NuxtLink
    :to="alternate.alternatePathFor(other.code, switchLocalePath(other.code))"
    :hreflang="other.language"
    no-prefetch
    data-testid="locale-switch"
    class="relative inline-flex items-center rounded-full border border-border bg-surface p-0.5 font-mono text-caption no-underline"
    @click="remember(other.code)"
  >
    <span
      v-for="l in OPTIONS"
      :key="l"
      class="rounded-full px-2 py-0.5 transition-colors"
      :class="l === locale ? 'bg-accent text-on-accent' : 'text-text-secondary'"
    >
      {{ l === "en" ? "EN" : "中" }}
    </span>
    <span class="sr-only">{{ t("nav.language", { target: other.name }) }}</span>
  </NuxtLink>
</template>

<script setup lang="ts">
import { buildLocaleCookie, type SiteLocale } from "../utils/localeMemory"

const OPTIONS = ["zh-TW", "en"] as const

const { t, locale, locales } = useI18n()
const switchLocalePath = useSwitchLocalePath()
// 分頁在另一語系不存在時，由頁面覆寫目標
const alternate = useAlternatePath()
const { consent } = useConsent()
function remember(code: string) {
  if (consent.value === "granted") document.cookie = buildLocaleCookie(code as SiteLocale)
}

const other = computed(() => {
  const code: SiteLocale = locale.value === "en" ? "zh-TW" : "en"
  const l = locales.value.find((x) => x.code === code)!
  return { code, name: l.name ?? code, language: l.language ?? code }
})
</script>
