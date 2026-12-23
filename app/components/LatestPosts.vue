<template>
  <section v-if="posts.length" aria-labelledby="posts-title" class="mx-auto max-w-5xl px-4 py-12">
    <div class="flex items-baseline justify-between gap-4">
      <h2 id="posts-title" class="text-h2 leading-heading font-bold tracking-heading">
        {{ t("home.posts.title") }}
      </h2>
      <NuxtLinkLocale to="/blog" class="shrink-0 text-small">{{
        t("home.posts.all")
      }}</NuxtLinkLocale>
    </div>
    <ol class="mt-4">
      <PostListItem v-for="post in posts" :key="post.path" :post="post" />
    </ol>
  </section>
</template>

<script setup lang="ts">
import type { BlogPostSummary } from "./PostListItem.vue"

defineProps<{ posts: BlogPostSummary[] }>()
const { t } = useI18n()
</script>
