<template>
  <div class="mx-auto max-w-3xl px-4 py-12">
    <h1 class="text-h1 leading-heading font-bold tracking-heading">{{ t("blog.title") }}</h1>
    <BlogIndex :page="page" />
  </div>
</template>

<script setup lang="ts">
import { PER_PAGE, alternateListPath, paginate } from "../../../utils/blog"

definePageMeta({ contentSources: ["data/tags.yml", "content/{locale}/blog/"] })

const { t, locale } = useI18n()
const route = useRoute()
const page = Number(route.params.page)
const { posts } = await useBlogIndex()
if (!/^\d+$/.test(String(route.params.page)) || page < 2 || page > paginate(posts.value, page).totalPages)
  throw createError({ statusCode: 404, statusMessage: "Page not found", fatal: true })

// 007 research R6：另一語系文章數可能不同（外部文章、草稿不成對），沒有第 N 頁時改指向列表第一頁
const other = locale.value === "en" ? "zh-TW" : "en"
const { data: otherCount } = await useAsyncData(`blog-count-${other}`, () => {
  let q = queryCollection(other === "en" ? "blog_en" : "blog_zh")
  if (!import.meta.dev) q = q.where("draft", "=", false)
  return q.count()
})
const otherTotal = Math.max(1, Math.ceil((otherCount.value ?? 0) / PER_PAGE))
useAlternatePath().overrideAlternatePaths({ [other]: alternateListPath(page, otherTotal) })

useHead({ title: () => t("blog.title") })
</script>
