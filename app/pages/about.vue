<script setup lang="ts">
// 規格見 specs/003-about/spec.md
definePageMeta({
  contentSources: [
    "content/{locale}/about.md",
    "content/{locale}/blog/",
    "content/{locale}/projects/",
    "data/profile.yml",
    "data/now.yml",
    "data/skills.yml",
    "data/resume.yml",
    "data/talks.yml",
    "data/services.yml",
  ],
})

const lang = useSiteLang().lang.value
const { data: about } = await useAsyncData(`about-${lang}`, () =>
  queryCollection(lang === "en" ? "about_en" : "about_zh").first(),
)
if (!about.value) throw createError({ statusCode: 404, statusMessage: "about.md not found" })

useHead({ title: () => about.value?.title })

const nowItems = pickNowItems(useNow().items)
const { posts } = await useLatestPosts()
// linkedTags：作品的技術標籤有文章時連到文章列表（005 FR-9）
const { projects, linkedTags } = await useFeaturedProjects()
const { items: writing } = useWriting()
const { items: talks } = useTalks()
useSeoMeta({ description: () => about.value?.description })
</script>

<template>
  <div v-if="about">
    <AboutIntro :about="about" />
    <NowList :items="nowItems" />
    <SkillList />
    <!-- 精選作品只有靜態卡片與連結：不 hydrate，省下卡片元件的 JS（005 research R10） -->
    <LazyFeaturedProjects hydrate-never :projects="projects" :linked-tags="linkedTags" />
    <WritingList :items="writing" />
    <TalkList :items="talks" />
    <LatestPosts :posts="posts" />
    <ServicesSection
      source="about"
      title-key="about.services.title"
      subtitle-key="about.services.subtitle"
      :contact-link="false"
    />
  </div>
</template>
