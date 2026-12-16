<script setup lang="ts">
// 測試專用頁面，只有跑 E2E 測試時才存在（由 modules/e2e-fixtures.ts 加入）。
// 用旅行足跡頁的 TravelFootprint 搭配特別的資料（地圖仍是建置時那兩張圖，不受影響）：
// - empty：沒有任何地點（009-AC7）
// - multi：亞洲 3、北美 1、歐洲 1，測洲的排序（009-AC3）。
//   這些代碼也列在 tests/fixtures/data/travel-multi.yml，#travel-geo 才會有它們的國名與洲別
import type { TravelPlace } from "../../modules/site-data"

const route = useRoute()
const variant = computed(() => String(route.params.variant))

const MULTI: TravelPlace[] = [
  { code: "TW", cities: [{ zh: "台北", en: "Taipei" }] },
  { code: "US", cities: [{ zh: "紐約", en: "New York" }] },
  { code: "JP", cities: [{ zh: "東京", en: "Tokyo" }] },
  { code: "FR", cities: [{ zh: "巴黎", en: "Paris" }] },
  { code: "TH", cities: [{ zh: "曼谷", en: "Bangkok" }] },
  { code: "VN", cities: [{ zh: "峴港", en: "Da Nang" }] },
]
const places = computed(() => (variant.value === "multi" ? MULTI : []))
</script>

<template>
  <div :data-variant="variant" class="mx-auto max-w-5xl px-4 py-12">
    <TravelFootprint :places="places" />
  </div>
</template>
