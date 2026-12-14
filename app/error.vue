<script setup lang="ts">
// FR-14、research R7、contracts §6
// 預先渲染成 404.html，所有不存在的網址共用同一份，所以中英並列，不依網址判斷語言。
import type { NuxtError } from "#app"

defineProps<{ error: NuxtError }>()

const { t } = useI18n()
const localePath = useLocalePath()

// 只輸出 <html lang>；不放 hreflang 與 canonical（不存在的網址不該被索引）
const head = useLocaleHead({ seo: false })
useHead(() => ({
  title: "404 · Hannah Wang",
  htmlAttrs: { lang: head.value.htmlAttrs.lang },
}))
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <a href="#main" class="skip-link">{{ t("nav.skipToContent") }}</a>
    <header>
      <AppHeader />
    </header>
    <main id="main" class="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-16">
      <p class="font-mono text-text-muted">{{ error.statusCode || 404 }}</p>
      <h1>
        {{ t("notFound.title") }}
        <span class="block text-h3 text-text-secondary" lang="en">{{ t("notFound.titleEn") }}</span>
      </h1>
      <p>{{ t("notFound.description") }}</p>
      <p lang="en">{{ t("notFound.descriptionEn") }}</p>
      <p>
        <NuxtLink :to="localePath('/')">{{ t("notFound.home") }}</NuxtLink>
        <span aria-hidden="true"> · </span>
        <NuxtLink :to="localePath('/')" lang="en">{{ t("notFound.homeEn") }}</NuxtLink>
      </p>
    </main>
    <footer>
      <AppFooter />
    </footer>
  </div>
</template>
