<template>
  <div class="mx-auto max-w-3xl px-4 py-12">
    <h1 class="text-h1 leading-heading font-bold tracking-heading">{{ t("blog.title") }}</h1>
    <BlogIndex :page="1" />
  </div>
</template>

<script setup lang="ts">
// 文章列表第 1 頁（specs/004-blog/spec.md FR-1～FR-4；contracts §2）
definePageMeta({ contentSources: ["data/tags.yml", "content/{locale}/blog/"] })

const { t } = useI18n()
useHead({ title: () => t("blog.title") })
</script>
