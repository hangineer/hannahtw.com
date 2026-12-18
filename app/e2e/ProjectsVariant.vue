<script setup lang="ts">
// 測試專用頁面，只有跑 E2E 測試時才存在（由 modules/e2e-fixtures.ts 加入）。
// empty：0 個作品時的列表（005-AC14）；同一次建置的作品資料有 5 個，無法同時測。
const route = useRoute()
const variant = computed(() => String(route.params.variant))
</script>

<template>
  <div :data-variant="variant" class="mx-auto max-w-5xl px-4 py-12">
    <ProjectIndex v-if="variant === 'empty'" :projects="[]" />
  </div>
</template>
