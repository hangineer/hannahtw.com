<script setup lang="ts">
// 測試專用頁面，只有跑 E2E 測試時才存在（由 modules/e2e-fixtures.ts 加入）。
// 用關於我頁的元件搭配特別的資料（近況少一類或 0 筆、精選作品 2 個或 0 個、寫作或演講 0 筆），
// 測試這些關於我頁本身資料無法同時呈現的情況。
const route = useRoute()
const variant = computed(() => String(route.params.variant))

const { items } = useNow()
const nowWithoutLearning = pickNowItems(items.filter((i) => i.type !== "learning"))

const { projects } = await useFeaturedProjects()
const firstTwo = computed(() => projects.value.slice(0, 2))
</script>

<template>
  <div :data-variant="variant">
    <NowList v-if="variant === 'now-no-learning'" :items="nowWithoutLearning" />
    <NowList v-else-if="variant === 'now-empty'" :items="[]" />
    <FeaturedProjects v-else-if="variant === 'projects-two'" :projects="firstTwo" />
    <FeaturedProjects v-else-if="variant === 'projects-empty'" :projects="[]" />
    <WritingList v-else-if="variant === 'writing-empty'" :items="[]" />
    <TalkList v-else-if="variant === 'talks-empty'" :items="[]" />
  </div>
</template>
