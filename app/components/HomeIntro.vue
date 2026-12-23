<template>
  <section aria-labelledby="intro-title" class="mx-auto max-w-5xl px-4 pt-6 pb-12 md:pt-12">
    <div class="relative pt-13">
      <StatusBubble :items="items" />
      <div data-testid="avatar-ring" class="avatar-ring">
        <picture>
          <source :srcset="`${profile.avatar}.avif`" type="image/avif" />
          <img
            :src="`${profile.avatar}.webp`"
            :alt="t('home.avatarAlt', { name: pick(profile.name) })"
            width="96"
            height="96"
            fetchpriority="high"
            class="size-24 rounded-full bg-surface lg:size-32"
          />
        </picture>
      </div>
    </div>

    <h1
      id="intro-title"
      class="mt-5 max-w-3xl text-display leading-tight font-bold tracking-heading text-text"
    >
      {{ pick(profile.intro) }}
    </h1>
    <p data-testid="intro-bio" class="mt-3 max-w-2xl text-body-lg text-text-secondary">
      {{ pick(profile.bio) }}
    </p>

    <p class="mt-4 flex gap-6">
      <NuxtLinkLocale to="/resume">{{ t("home.intro.resume") }}</NuxtLinkLocale>
      <a href="#contact">{{ t("home.intro.contact") }}</a>
    </p>
  </section>
</template>

<script setup lang="ts">
// 首頁：大頭照（含漸層框與狀態泡泡）、一句介紹、補充說明、「經歷」「聯絡」連結。
import type { NowItem } from "../../modules/site-data"

defineProps<{ items: NowItem[] }>()

const { t } = useI18n()
const { profile, pick } = useProfile()
</script>

<style scoped>
/* 大頭照外圈水藍到暖橘的漸層框（像 IG 限動框），顏色來自 tokens */
.avatar-ring {
  display: inline-block;
  padding: 3px;
  border-radius: 9999px;
  background: conic-gradient(
    from 210deg,
    var(--color-accent),
    var(--color-warm),
    var(--color-accent)
  );
}
.avatar-ring img {
  display: block;
  border: 3px solid var(--color-bg);
}
</style>
