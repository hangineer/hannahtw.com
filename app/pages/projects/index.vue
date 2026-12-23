<template>
  <div class="mx-auto max-w-5xl px-4 py-12">
    <h1 class="text-h1 leading-heading font-bold tracking-heading">{{ t("projects.title") }}</h1>
    <LazyProjectIndex hydrate-never :projects="projects" :linked-tags="linkedTags" />
  </div>
</template>

<script setup lang="ts">
// 作品列表（specs/005-projects/spec.md FR-1～FR-4、FR-9；contracts §2）
definePageMeta({
  contentSources: ["data/tags.yml", "content/{locale}/projects/", "content/{locale}/blog/"],
})

const { t } = useI18n()
const { projects } = await useProjectIndex()
// 技術標籤有文章時連到文章列表（FR-9）
const { posts } = await useBlogIndex()
const linkedTags = computed(() => tagsWithPosts(posts.value))

useHead({ title: () => t("projects.title") })
useSeoMeta({ description: () => t("projects.description") })
</script>
