<script setup lang="ts">
// FR-1～5；contracts §2
// 語系選單和手機選單等使用者真的要點（滑鼠移過去、點擊、Tab 到）時才載入程式，
// 每頁一開始要下載的 JavaScript 因此少了約 24 KB，首頁才不會超過 150 KB 的上限。
const { t } = useI18n()
const localePath = useLocalePath()
</script>

<template>
  <div class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
    <NuxtLink :to="localePath('/')" class="font-medium text-text no-underline"
      >Hannah Wang</NuxtLink
    >

    <nav :aria-label="t('nav.main')" class="hidden md:block">
      <NavLinks />
    </nav>

    <div class="flex items-center gap-2">
      <div class="hidden items-center gap-2 md:flex">
        <LazyLocaleSwitcher hydrate-on-interaction />
        <ThemeToggle />
      </div>
      <div class="md:hidden">
        <LazyMobileMenu hydrate-on-interaction />
      </div>
    </div>
  </div>
</template>
