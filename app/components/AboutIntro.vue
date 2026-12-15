<script setup lang="ts">
// 關於我的頭部與故事（specs/003-about/contracts/ui-contract.md §2）：
// 照片、H1 姓名、一句話身分（about.md 的 headline）、GitHub／LinkedIn／Email／經歷連結，
// 一條分隔線，下面是 2–3 段故事。手機照片在上；768 px 以上照片在左、文字在右。
// 手機 375 × 667 的第一個畫面要看得到照片和 H1，改版面時要注意高度。
import type { AboutZhCollectionItem } from "@nuxt/content"

defineProps<{ about: AboutZhCollectionItem }>()

const { t } = useI18n()
const { profile, pick } = useProfile()
const { track } = useAnalytics()

// 依 GitHub、LinkedIn 的順序排；profile.yml 沒有的就不顯示
const social = computed(() =>
  (["github", "linkedin"] as const)
    .map((type) => profile.social.find((s) => s.type === type))
    .filter((s) => s !== undefined),
)
const SOCIAL_LABEL = { github: "GitHub", linkedin: "LinkedIn" } as const
</script>

<template>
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

    <!-- 故事是靜態文字，不需要 Vue 接手（hydrate-never），Markdown 渲染程式就不會下載到瀏覽器 -->
    <LazyContentRenderer
      hydrate-never
      :value="about"
      data-testid="about-story"
      class="story mt-10 max-w-2xl text-body-lg text-text-secondary"
    />
  </section>
</template>

<style scoped>
.story :deep(p + p) {
  margin-top: 1em;
}
</style>
