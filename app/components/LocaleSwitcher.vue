<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger
      :aria-label="t('nav.language', { current: short(current?.code ?? 'zh-TW') })"
      class="rounded px-2 py-1 font-mono text-small text-text-secondary hover:text-text"
    >
      {{ short(current?.code ?? "zh-TW") }}
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent
        align="end"
        :side-offset="6"
        class="z-50 min-w-28 rounded border border-border bg-raised p-1 text-small"
      >
        <DropdownMenuItem v-for="l in locales" :key="l.code" as-child>
          <NuxtLink
            :to="alternate.alternatePathFor(l.code, switchLocalePath(l.code))"
            :lang="l.language"
            class="block rounded px-3 py-1.5 text-text no-underline data-highlighted:bg-accent-subtle"
            @click="remember(l.code)"
          >
            {{ l.name }}
          </NuxtLink>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

<script setup lang="ts">
import { buildLocaleCookie, type SiteLocale } from "../utils/localeMemory"

const { t, locale, locales } = useI18n()
const switchLocalePath = useSwitchLocalePath()
// 分頁在另一語系不存在時，由頁面覆寫目標
const alternate = useAlternatePath()
const { consent } = useConsent()
function remember(code: string) {
  if (consent.value === "granted") document.cookie = buildLocaleCookie(code as SiteLocale)
}

const current = computed(() => locales.value.find((l) => l.code === locale.value))
const short = (code: string) => (code === "en" ? "EN" : "中")
</script>
