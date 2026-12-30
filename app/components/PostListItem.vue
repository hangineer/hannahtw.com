<template>
  <li
    data-testid="post-item"
    class="flex flex-col gap-1 border-b border-border py-4 last:border-b-0"
  >
    <component :is="`h${headingLevel}`" class="text-h3 leading-heading font-medium">
      <ExternalLink v-if="post.external" :href="post.external" class="text-text">
        {{ post.title }}<span class="sr-only">{{ t("common.newTab") }}</span>
      </ExternalLink>
      <NuxtLinkLocale v-else :to="post.path" class="text-text">{{ post.title }}</NuxtLinkLocale>
      <span
        v-if="post.draft"
        data-testid="draft-badge"
        class="ml-2 rounded border border-border px-1.5 align-middle text-caption font-normal text-text-secondary"
        >{{ t("blog.draft") }}</span
      >
    </component>
    <p v-if="description && post.description" class="text-text-secondary">
      {{ post.description }}
    </p>
    <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-muted">
      <time :datetime="day">{{ label }}</time>
      <span
        v-if="post.external"
        class="rounded border border-border px-1.5 font-mono text-text-secondary"
        >{{ t("post.external") }}</span
      >
      <span v-for="name in tagNames" :key="name" class="font-mono text-accent">#{{ name }}</span>
    </p>
  </li>
</template>

<script setup lang="ts">
// 外部文章（例如 iThome 鐵人賽）會標示「外部」，並在新分頁開啟原文。
// pnpm dev 時草稿標示「草稿」（specs/004-blog/contracts §3）。
import tagList from "#tags"
import { formatLastUpdated } from "../utils/lastUpdated"

export type BlogPostSummary = {
  path: string
  title: string
  /** 發布日期，例如 2026-12-15T00:00:00.000Z */
  date: string
  tags: string[]
  external?: string
  description?: string
  /** 只有 pnpm dev 會出現 true（004 FR-12） */
  draft?: boolean
  readingTime?: number
  cover?: string
}

const props = withDefaults(
  defineProps<{
    post: BlogPostSummary
    /** 顯示摘要（文章列表頁的「列表」用） */
    description?: boolean
    headingLevel?: 2 | 3
  }>(),
  { description: false, headingLevel: 3 },
)

const { t } = useI18n()
const { lang, pick } = useSiteLang()

const day = computed(() => props.post.date.slice(0, 10))
const label = computed(() => formatLastUpdated(new Date(`${day.value}T12:00:00+08:00`), lang.value))
const tagNames = computed(() =>
  props.post.tags.map((id) => {
    const tag = tagList.find((tg) => tg.id === id)
    return tag ? pick(tag.name) : id
  }),
)
</script>
