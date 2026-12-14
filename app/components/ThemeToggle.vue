<script setup lang="ts">
// FR-13；contracts §2：aria-pressed 表示是否為淺色，aria-label 依狀態變化
const { t } = useI18n()
const { theme, toggle } = useTheme()
const isLight = computed({
  get: () => theme.value === "light",
  set: () => toggle(),
})
</script>

<template>
  <Toggle
    v-model="isLight"
    :aria-label="isLight ? t('theme.toDark') : t('theme.toLight')"
    class="rounded p-2 text-text-secondary hover:text-text"
  >
    <!-- 深色時顯示太陽（切到淺色），淺色時顯示月亮（切到深色） -->
    <svg
      v-if="!isLight"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    >
      <circle cx="12" cy="12" r="4" />
      <path
        d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
      />
    </svg>
    <svg
      v-else
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    >
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  </Toggle>
</template>
