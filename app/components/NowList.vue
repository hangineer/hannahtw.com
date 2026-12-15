<script setup lang="ts">
// 關於我的「最近在做的事」：在讀、最近去了、在學各一行，後面附更新月份。
// 挑哪幾筆的規則和首頁泡泡相同（pickNowItems）；0 筆時整個區塊不顯示。
import type { NowItem } from "../../modules/site-data"

defineProps<{ items: NowItem[] }>()

const { t, locale } = useI18n()
const { pick } = useSiteLang()
const month = (date: string) => formatNowMonth(date, locale.value === "en" ? "en" : "zh-TW")
</script>

<template>
  <section v-if="items.length" aria-labelledby="now-title" class="mx-auto max-w-5xl px-4 py-12">
    <h2 id="now-title" class="text-h2 leading-heading font-bold tracking-heading">
      {{ t("about.now.title") }}
    </h2>
    <ul class="mt-4 space-y-2">
      <li v-for="item in items" :key="item.type" class="flex flex-wrap items-baseline gap-x-3">
        <span>
          <span aria-hidden="true" class="mr-2">{{ NOW_EMOJI[item.type] }}</span>
          {{ t(`now.${item.type}`, { text: pick(item.text) }) }}
        </span>
        <time :datetime="month(item.updatedAt).datetime" class="text-small text-text-muted">
          {{ month(item.updatedAt).text }}
        </time>
      </li>
    </ul>
  </section>
</template>
