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

// 一句話身分、故事、頁面標題都寫在 content/{zh,en}/about.md
const { lang } = useSiteLang()
const { data: about } = await useAsyncData(
  () => `about-${lang.value}`,
  () => queryCollection(lang.value === "en" ? "about_en" : "about_zh").first(),
  { watch: [lang] },
)
if (!about.value) throw createError({ statusCode: 404, statusMessage: "about.md not found" })

useHead({ title: () => about.value?.title })

const nowItems = pickNowItems(useNow().items)
const { posts } = await useLatestPosts()
const { projects } = await useFeaturedProjects()
const { items: writing } = useWriting()
const { items: talks } = useTalks()
useSeoMeta({ description: () => about.value?.description })
</script>

<template>
  <div v-if="about">
    <AboutIntro :about="about" />
    <NowList :items="nowItems" />
    <SkillList />
    <FeaturedProjects :projects="projects" />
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
