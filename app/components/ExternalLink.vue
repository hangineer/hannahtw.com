<template>
  <a :href="href" target="_blank" rel="noopener"><slot /></a>
</template>

<script setup lang="ts">
// 外部連結一律新分頁開啟並加 rel="noopener"（憲章 4）
defineProps<{ href: string }>()
</script>
