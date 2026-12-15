<script setup lang="ts">
import { pickNowItems } from "../utils/now"

definePageMeta({
  contentSources: [
    "data/profile.yml",
    "data/now.yml",
    "data/services.yml",
    "data/travel.yml",
    "content/{locale}/blog/",
  ],
})

const { items } = useNow()
const nowItems = pickNowItems(items)

// 目前語系最新的 3 篇文章，草稿（draft: true）不列入
const { lang } = useSiteLang()
const { data: posts } = await useAsyncData(
  () => `home-latest-posts-${lang.value}`,
  () =>
    queryCollection(lang.value === "en" ? "blog_en" : "blog_zh")
      .where("draft", "=", false)
      .order("date", "DESC")
      .limit(3)
      .select("path", "title", "date", "tags", "external")
      .all(),
  { watch: [lang] },
)
</script>

<template>
  <div>
    <HomeIntro :items="nowItems" />
    <LatestPosts :posts="posts ?? []" />
    <ServicesSection source="home" />
    <TravelPreview />
  </div>
</template>
