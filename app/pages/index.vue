<template>
  <div>
    <HomeIntro :items="nowItems" />
    <LatestPosts :posts="posts" />
    <LazyServicesSection hydrate-on-visible source="home" />
  </div>
</template>

<script setup lang="ts">
import { ROOT_REDIRECT_SCRIPT } from "../utils/localeMemory"
import { pickNowItems } from "../utils/now"

definePageMeta({
  contentSources: [
    "data/profile.yml",
    "data/now.yml",
    "data/services.yml",
    "content/{locale}/blog/",
  ],
})

const { locale } = useI18n()
if (import.meta.server && locale.value === "zh-TW") {
  useHead({
    script: [{ innerHTML: ROOT_REDIRECT_SCRIPT, tagPosition: "head", tagPriority: "critical" }],
  })
}

const { items } = useNow()
const nowItems = pickNowItems(items)

const { posts } = await useLatestPosts()
</script>
