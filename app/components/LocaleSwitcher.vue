<script setup lang="ts">
// FR-3；research R6：保留目前頁面切換語系
const { t, locale, locales } = useI18n()
const switchLocalePath = useSwitchLocalePath()

const current = computed(() => locales.value.find((l) => l.code === locale.value))
const short = (code: string) => (code === "en" ? "EN" : "中")
</script>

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
            :to="switchLocalePath(l.code)"
            :lang="l.language"
            class="block rounded px-3 py-1.5 text-text no-underline data-[highlighted]:bg-accent-subtle"
          >
            {{ l.name }}
          </NuxtLink>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
