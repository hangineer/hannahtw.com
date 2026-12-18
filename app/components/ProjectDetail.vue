<script setup lang="ts">
// 作品詳細頁的畫面（specs/005-projects/contracts §4）。頁面負責查資料，這裡只排版。
// 沒有互動（只有靜態文字與連結），頁面用 hydrate-never 渲染，瀏覽器不下載這個元件與 Markdown 渲染程式（research R5、R10）。
// 固定順序：封面 → H1 → 資訊列（期間、角色、技術）→ 內文 4 個 H2 → 連結 → 上一個／下一個。
// - 封面在第一個畫面，是 LCP，所以不延遲載入（列表卡片才延遲，005-AC4）。
// - 技術標籤在 linkedTags 裡（目前語系有文章）時連到文章列表（FR-9）。
import tagList from "#tags"
import type { ProjectsZhCollectionItem } from "@nuxt/content"

type NavItem = { path: string; title: string }

const props = defineProps<{
  project: ProjectsZhCollectionItem
  nav: { prev?: NavItem; next?: NavItem }
  linkedTags: ReadonlySet<string>
}>()

const { t } = useI18n()
const { pick } = useSiteLang()
const p = props.project

const techs = computed(() =>
  p.tech.map((id) => {
    const tag = tagList.find((tg) => tg.id === id)
    return { id, name: tag ? pick(tag.name) : id, linked: props.linkedTags.has(id) }
  }),
)
</script>

<template>
  <article class="mx-auto max-w-3xl px-4 py-12">
    <picture>
      <source :srcset="`${p.cover}.avif`" type="image/avif" />
      <img
        :src="`${p.cover}.webp`"
        :alt="p.coverAlt"
        width="1280"
        height="720"
        fetchpriority="high"
        class="aspect-video w-full rounded-lg bg-raised object-cover"
      />
    </picture>

    <h1 class="mt-8 text-h1 leading-heading font-bold tracking-heading">{{ p.title }}</h1>

    <dl
      data-testid="project-meta"
      class="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-small text-text-secondary"
    >
      <dt class="text-text-muted">{{ t("projects.period") }}</dt>
      <dd>{{ p.period }}</dd>
      <dt class="text-text-muted">{{ t("projects.role") }}</dt>
      <dd>{{ p.role }}</dd>
      <dt class="text-text-muted">{{ t("projects.tech") }}</dt>
      <dd>
        <ul class="flex flex-wrap gap-2">
          <li v-for="tech in techs" :key="tech.id">
            <NuxtLinkLocale
              v-if="tech.linked"
              :to="{ path: '/blog', query: { tag: tech.id } }"
              class="block rounded-sm bg-accent-subtle px-2 py-0.5 font-mono text-caption text-accent underline underline-offset-2 hover:text-text"
              >{{ tech.name }}</NuxtLinkLocale
            >
            <span
              v-else
              class="block rounded-sm bg-accent-subtle px-2 py-0.5 font-mono text-caption text-text"
              >{{ tech.name }}</span
            >
          </li>
        </ul>
      </dd>
    </dl>

    <div data-testid="project-body" class="post-body mt-10">
      <ContentRenderer :value="p" />
    </div>

    <section aria-labelledby="project-links-title" class="post-body mt-12">
      <h2 id="project-links-title">{{ t("projects.links") }}</h2>
      <ul class="mt-4">
        <li v-for="link in p.links" :key="link.url">
          <ExternalLink :href="link.url"
            >{{ link.label }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
          >
        </li>
      </ul>
    </section>

    <nav
      v-if="nav.prev || nav.next"
      :aria-label="t('projects.nav')"
      data-testid="project-nav"
      class="mt-12 flex justify-between gap-4 border-t border-border pt-6 text-small"
    >
      <NuxtLinkLocale v-if="nav.prev" :to="nav.prev.path" rel="prev" class="max-w-[45%]">
        <span class="block text-caption text-text-muted">{{ t("projects.prev") }}</span>
        {{ nav.prev.title }}
      </NuxtLinkLocale>
      <span v-else />
      <NuxtLinkLocale
        v-if="nav.next"
        :to="nav.next.path"
        rel="next"
        class="max-w-[45%] text-right"
      >
        <span class="block text-caption text-text-muted">{{ t("projects.next") }}</span>
        {{ nav.next.title }}
      </NuxtLinkLocale>
    </nav>
  </article>
</template>
