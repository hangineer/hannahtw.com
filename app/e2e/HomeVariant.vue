<template>
  <div>
    <HomeIntro v-if="variant === 'now-single'" :items="single" />
    <HomeIntro v-else-if="variant === 'now-empty'" :items="[]" />
    <LatestPosts v-else-if="variant === 'posts-empty'" :posts="[]" />
    <LatestPosts v-else-if="variant === 'posts-two'" :posts="posts.slice(0, 2)" />
  </div>
</template>

<script setup lang="ts">
// 測試專用頁面，只有跑 E2E 測試時才存在（由 modules/e2e-fixtures.ts 加入）。
// 用首頁的元件搭配特別的資料（只有 1 筆近況、0 筆近況、0 篇或 2 篇文章），
// 測試這些首頁本身資料無法同時呈現的情況。
import type { NowItem } from "../../modules/site-data"

const route = useRoute()
const variant = computed(() => String(route.params.variant))

const { posts } = await useLatestPosts()

const single: NowItem[] = [
  { type: "learning", text: { zh: "單筆主題", en: "Single Topic" }, updatedAt: "2026-12-01" },
]
</script>
