<template>
  <div>
    <LatestPosts v-if="variant === 'posts-empty'" :posts="[]" />
    <LatestPosts v-else-if="variant === 'posts-two'" :posts="posts.slice(0, 2)" />
    <ServiceDialog v-else-if="dialogService" open :service="dialogService" source="home" />
  </div>
</template>

<script setup lang="ts">
// 測試專用頁面，只有跑 E2E 測試時才存在（由 modules/e2e-fixtures.ts 加入）。
// 用首頁的元件搭配特別的資料（0 篇或 2 篇文章），
// 測試這些首頁本身資料無法同時呈現的情況。
// services-*：直接開著服務視窗，資料是沒有 proofs 的卡片、內容很長的卡片（002-AC15、AC17）。
import type { Service } from "../../modules/site-data"

const route = useRoute()
const variant = computed(() => String(route.params.variant))

const { posts } = await useLatestPosts()

const L = (zh: string, en: string) => ({ zh, en })
const noProofs: Service = {
  id: "no-proofs",
  title: L("沒有實績的服務", "No Proofs"),
  description: L("說明", "Description"),
  details: [L("細項一", "Detail one"), L("細項二", "Detail two")],
  icon: "collab",
  action: "mailto",
}
const longText = L("很長的細項文字".repeat(8), "A long line of detail text. ".repeat(5))
const long: Service = {
  ...noProofs,
  id: "long",
  title: L("內容很長的服務", "Long Service"),
  details: Array.from({ length: 5 }, () => longText),
  proofs: Array.from({ length: 5 }, () => ({ text: longText, url: "https://example.com" })),
}

// services-* 共用同一個視窗，只換資料
const DIALOG_SERVICES: Record<string, Service> = {
  "services-no-proofs": noProofs,
  "services-long": long,
}
const dialogService = computed(() => DIALOG_SERVICES[variant.value])
</script>
