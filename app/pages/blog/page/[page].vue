<template>
  <div class="mx-auto max-w-3xl px-4 py-12">
    <h1 class="text-h1 leading-heading font-bold tracking-heading">{{ t("blog.title") }}</h1>
    <BlogIndex :page="page" />
  </div>
</template>

<script setup lang="ts">
// 文章列表第 2 頁起（specs/004-blog/spec.md FR-1；contracts §1）。
// 第 1 頁只有 /blog：/blog/page/1、非整數、超過總頁數都是 404。
import { paginate } from "../../../utils/blog"

definePageMeta({ contentSources: ["data/tags.yml", "content/{locale}/blog/"] })

const { t } = useI18n()
const route = useRoute()
const page = Number(route.params.page)
const { posts } = await useBlogIndex()
if (!/^\d+$/.test(String(route.params.page)) || page < 2 || page > paginate(posts.value, page).totalPages)
  throw createError({ statusCode: 404, statusMessage: "Page not found", fatal: true })

useHead({ title: () => t("blog.title") })
</script>
