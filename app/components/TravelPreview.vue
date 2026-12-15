<script setup lang="ts">
// 首頁的「旅行足跡」區塊：世界地圖縮圖 +「去過 N 個國家／地區」。
// 台灣是家，不算在 N 裡；除了台灣沒有其他地點時，整個區塊不顯示。
// 生活頁（V1.1）上線前國家數只是文字；上線後把 TRAVEL_LINK 改成 /life，就會變成連結並加上「→」。
import map from "#travel-map"
import { TRAVEL_LINK, countVisited } from "../utils/travel"

const { t } = useI18n()
const { places } = useTravel()
const count = countVisited(places)
</script>

<template>
  <section v-if="count > 0" aria-labelledby="travel-title" class="mx-auto max-w-5xl px-4 py-12">
    <div class="flex items-baseline justify-between gap-4">
      <h2 id="travel-title" class="text-h2 leading-heading font-bold tracking-heading">
        {{ t("home.travel.title") }}
      </h2>
      <NuxtLinkLocale
        v-if="TRAVEL_LINK"
        :to="TRAVEL_LINK"
        data-testid="travel-count"
        class="shrink-0 text-small"
        >{{ t("home.travel.count", { n: count }, count) }} →</NuxtLinkLocale
      >
      <p v-else data-testid="travel-count" class="shrink-0 text-small text-text-secondary">
        {{ t("home.travel.count", { n: count }, count) }}
      </p>
    </div>
    <div class="mt-6 rounded-lg border border-border bg-surface p-4">
      <img
        :src="map.dark"
        :alt="t('home.travel.mapAlt')"
        :width="map.width"
        :height="map.height"
        loading="lazy"
        class="travel-map-dark h-auto w-full"
      />
      <img
        :src="map.light"
        :alt="t('home.travel.mapAlt')"
        :width="map.width"
        :height="map.height"
        loading="lazy"
        class="travel-map-light h-auto w-full"
      />
    </div>
  </section>
</template>

<style>
/* 深色主題顯示深色地圖、淺色顯示淺色地圖；隱藏的那張不會下載。
   這段不用 scoped，因為要對照 <html> 上的 data-theme 屬性 */
.travel-map-light {
  display: none;
}
[data-theme="light"] .travel-map-dark {
  display: none;
}
[data-theme="light"] .travel-map-light {
  display: block;
}
</style>
