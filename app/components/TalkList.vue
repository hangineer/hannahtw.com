<script setup lang="ts">
// 「內外部演講」（contracts §6）：依日期新到舊，每筆是「日期 活動：題目（連結）」。
// 日期格式和頁尾「最後更新」相同（中文 2026/06/29、英文 Jun 29, 2026）；沒有連結時不輸出括號；
// 0 筆時整個區塊不顯示。
import type { Talk } from "../../modules/site-data"

defineProps<{ items: Talk[] }>()

const { t } = useI18n()
const { pick, lang } = useSiteLang()
const colon = computed(() => (lang.value === "en" ? ": " : "："))
const sep = computed(() => (lang.value === "en" ? ", " : "、"))
const open = computed(() => (lang.value === "en" ? " (" : "（"))
const close = computed(() => (lang.value === "en" ? ")" : "）"))
// YYYY-MM-DD 會被當成 UTC 午夜，換成台北時間仍是同一天
const dateText = (date: string) => formatLastUpdated(new Date(date), lang.value)
</script>

<template>
  <section v-if="items.length" aria-labelledby="talks-title" class="mx-auto max-w-5xl px-4 py-12">
    <h2 id="talks-title" class="text-h2 leading-heading font-bold tracking-heading">
      {{ t("about.talks.title") }}
    </h2>
    <ul class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary">
      <li v-for="(talk, i) in items" :key="i">
        <time :datetime="talk.date" class="font-mono text-small text-text-muted">{{
          dateText(talk.date)
        }}</time>
        {{ pick(talk.event) }}{{ colon }}{{ pick(talk.title)
        }}<template v-if="talk.links?.length"
          >{{ open
          }}<template v-for="(link, j) in talk.links" :key="j"
            ><template v-if="j > 0">{{ sep }}</template
            ><ExternalLink :href="link.url" class="underline underline-offset-4"
              >{{ pick(link.label)
              }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
            ></template
          >{{ close }}</template
        >
      </li>
    </ul>
  </section>
</template>
