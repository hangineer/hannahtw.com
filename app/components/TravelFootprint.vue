<script setup lang="ts">
import map from "#travel-map"
import type { TravelPlace } from "../../modules/site-data"
import {
  HOME_CODE,
  countCities,
  countVisited,
  groupByContinent,
  visibleCities,
} from "../utils/travel"

const props = defineProps<{ places: readonly TravelPlace[] }>()

const { t } = useI18n()
const { geo, pick, lang } = useTravel()

const stats = computed(() => {
  const n = countVisited(props.places)
  const m = countCities(props.places)
  return t("travel.stats", {
    countries: t("travel.countries", { n }, n),
    cities: t("travel.cities", { n: m }, m),
  })
})
const groups = computed(() => groupByContinent(props.places, (code) => geo[code]!.continent))
const sep = computed(() => (lang.value === "en" ? ", " : "、"))
const citiesText = (p: TravelPlace) =>
  visibleCities(pick(geo[p.code]!.name), p.cities.map(pick)).join(sep.value)
</script>

<template>
  <p data-testid="travel-stats" class="mt-3 text-text-secondary">{{ stats }}</p>
  <div class="mt-8 rounded-lg border border-border bg-surface p-4">
    <img
      :src="map.dark"
      :alt="t('travel.mapAlt')"
      :width="map.width"
      :height="map.height"
      class="travel-map-dark h-auto w-full"
    />
    <img
      :src="map.light"
      :alt="t('travel.mapAlt')"
      :width="map.width"
      :height="map.height"
      class="travel-map-light h-auto w-full"
    />
  </div>

  <section aria-labelledby="travel-list-title" class="mt-12">
    <h2 id="travel-list-title" class="sr-only">{{ t("travel.listTitle") }}</h2>
    <p v-if="!places.length" data-testid="travel-empty" class="text-text-secondary">
      {{ t("travel.empty") }}
    </p>
    <div v-else class="grid gap-8 md:grid-cols-2">
      <section v-for="g in groups" :key="g.continent" :aria-labelledby="`continent-${g.continent}`">
        <h3 :id="`continent-${g.continent}`" class="text-h3 leading-heading font-bold">
          {{ t(`travel.continent.${g.continent}`) }}
        </h3>
        <ul class="mt-3 space-y-2">
          <li v-for="p in g.places" :key="p.code" :data-code="p.code" class="text-text-secondary">
            <span class="font-medium text-text">{{ pick(geo[p.code]!.name) }}</span>
            <span
              v-if="p.code === HOME_CODE"
              data-testid="home-badge"
              class="ml-2 rounded border border-border px-1.5 text-small"
              >{{ t("travel.home") }}</span
            >
            <span v-if="citiesText(p)" class="ml-2">{{ citiesText(p) }}</span>
            <template v-for="(l, i) in p.links ?? []" :key="i">
              <span aria-hidden="true">{{ i === 0 ? " · " : sep }}</span>
              <ExternalLink :href="l.url" class="underline underline-offset-4"
                >{{ pick(l.label)
                }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
              >
            </template>
          </li>
        </ul>
      </section>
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
