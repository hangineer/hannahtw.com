<script setup lang="ts">
// FR-1～5；contracts §2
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
        <LocaleSwitcher />
        <ThemeToggle />
      </div>
      <div class="md:hidden">
        <MobileMenu />
      </div>
    </div>
  </div>
</template>
