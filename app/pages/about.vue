<template>
  <div v-if="about">
    <section aria-labelledby="about-intro-title" class="mx-auto max-w-5xl px-4 pt-6 pb-12 md:pt-12">
      <div class="flex flex-col gap-5 md:flex-row md:items-center md:gap-8">
        <picture class="shrink-0">
          <source :srcset="`${profile.avatar}.avif`" type="image/avif" />
          <img
            :src="`${profile.avatar}.webp`"
            :alt="t('home.avatarAlt', { name: pick(profile.name) })"
            width="128"
            height="128"
            fetchpriority="high"
            class="size-32 rounded-full bg-surface lg:size-40"
          />
        </picture>

        <div>
          <h1
            id="about-intro-title"
            class="text-h1 leading-heading font-bold tracking-heading text-text"
          >
            {{ pick(profile.name) }}
          </h1>
          <p data-testid="about-headline" class="mt-2 text-body-lg text-text-secondary">
            {{ about.headline }}
          </p>
          <ul data-testid="about-links" class="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            <li v-for="s in social" :key="s.type">
              <ExternalLink :href="s.url"
                >{{ SOCIAL_LABEL[s.type]
                }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
              >
            </li>
            <li>
              <a
                class="ph-sensitive"
                :href="buildMailto(profile.email)"
                @click="track('email_click', { source: 'about' })"
                >{{ t("about.intro.email") }}</a
              >
            </li>
            <li>
              <NuxtLinkLocale to="/resume">{{ t("home.intro.resume") }}</NuxtLinkLocale>
            </li>
          </ul>
        </div>
      </div>

      <hr class="mt-10 border-border" />

      <LazyContentRenderer
        hydrate-never
        :value="about"
        data-testid="about-story"
        class="story mt-10 max-w-2xl text-body-lg text-text-secondary"
      />
    </section>

    <NowList :items="nowItems" />

    <section aria-labelledby="skills-title" class="mx-auto max-w-5xl px-4 py-12">
      <h2 id="skills-title" class="text-h2 leading-heading font-bold tracking-heading">
        {{ t("about.skills.title") }}
      </h2>
      <ul class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary">
        <li v-for="(s, i) in skills" :key="i">
          <strong class="font-bold text-text">{{ text(s.label) }}</strong>{{ colon
          }}{{ s.items.map(text).join(sep) }}
        </li>
      </ul>
    </section>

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

const { t } = useI18n()
const lang = useSiteLang().lang.value
const { data: about } = await useAsyncData(`about-${lang}`, () =>
  queryCollection(lang === "en" ? "about_en" : "about_zh").first(),
)
if (!about.value) throw createError({ statusCode: 404, statusMessage: "about.md not found" })

useHead({ title: () => about.value?.title })

const { profile, pick } = useProfile()
const { track } = useAnalytics()
const social = computed(() =>
  (["github", "linkedin"] as const)
    .map((type) => profile.social.find((s) => s.type === type))
    .filter((s) => s !== undefined),
)
const SOCIAL_LABEL = { github: "GitHub", linkedin: "LinkedIn" } as const

const { skills, text } = useSkills()
const colon = lang === "en" ? ": " : "："
const sep = lang === "en" ? ", " : "、"

const nowItems = pickNowItems(useNow().items)
const { posts } = await useLatestPosts()
// linkedTags：作品的技術標籤有文章時連到文章列表（005 FR-9）
const { projects, linkedTags } = await useFeaturedProjects()
const { items: writing } = useWriting()
const { items: talks } = useTalks()
useSeoMeta({ description: () => about.value?.description })
</script>

<style scoped>
.story :deep(p + p) {
  margin-top: 1em;
}
</style>
