<template>
  <section v-if="items.length" aria-labelledby="writing-title" class="mx-auto max-w-5xl px-4 py-12">
    <h2 id="writing-title" class="text-h2 leading-heading font-bold tracking-heading">
      {{ t("about.writing.title") }}
    </h2>
    <ul class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary">
      <li v-for="(w, i) in items" :key="i">
        {{ w.year }}{{ colon
        }}<ExternalLink :href="w.url" class="underline underline-offset-4"
          >{{ pick(w.title) }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
        ><template v-if="w.note">{{ comma }}{{ pick(w.note) }}</template>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
// 資料是 data/resume.yml 的 writing，006 經歷頁也可以用這個元件
import type { WritingItem } from "../../modules/site-data"

defineProps<{ items: WritingItem[] }>()

const { t } = useI18n()
const { pick, lang } = useSiteLang()
const colon = computed(() => (lang.value === "en" ? ": " : "："))
const comma = computed(() => (lang.value === "en" ? ", " : "，"))
</script>
