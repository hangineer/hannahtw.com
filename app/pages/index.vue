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

const { posts } = await useLatestPosts()
</script>

<template>
  <div>
    <HomeIntro :items="nowItems" />
    <LatestPosts :posts="posts" />
    <ServicesSection source="home" />
    <TravelPreview />
  </div>
</template>
