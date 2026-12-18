<script setup lang="ts">
// 一張作品卡片：封面、名稱、一句說明、技術標籤。關於我的精選作品與 005 作品列表共用。
// 只有名稱是連到詳細頁的連結（整張卡片不是連結），因為技術標籤也可能是連結。
// 技術標籤：在 linkedTags 裡（目前語系有文章）時連到 /blog?tag=…，否則只顯示文字（005 FR-9、research R4）。
// showCategory：作品列表在名稱上方顯示類別（005 FR-3）；關於我的精選作品不顯示。
import tagList from "#tags"

export type ProjectSummary = {
  path: string
  title: string
  summary: string
  cover: string
  coverAlt: string
  category: string[]
  tech: string[]
  order: number
  period: string
  featured?: boolean
}

const props = withDefaults(
  defineProps<{ project: ProjectSummary; linkedTags?: ReadonlySet<string>; showCategory?: boolean }>(),
  { linkedTags: () => new Set<string>(), showCategory: false },
)
const { pick } = useSiteLang()
const { t } = useI18n()

const categories = computed(() =>
  props.showCategory ? props.project.category.map((id) => t(`projects.category.${id}`)) : [],
)

const techs = computed(() =>
  props.project.tech.map((id) => {
    const tag = tagList.find((tg) => tg.id === id)
    return { id, name: tag ? pick(tag.name) : id, linked: props.linkedTags.has(id) }
  }),
)
</script>

<template>
  <li>
    <article
      class="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface"
    >
      <picture>
        <source :srcset="`${project.cover}.avif`" type="image/avif" />
        <img
          :src="`${project.cover}.webp`"
          :alt="project.coverAlt"
          width="640"
          height="360"
          loading="lazy"
          class="aspect-video w-full bg-raised object-cover"
        />
      </picture>
      <div class="flex flex-1 flex-col p-5">
        <p
          v-if="categories.length"
          data-testid="project-category"
          class="mb-1 text-caption text-text-secondary"
        >
          {{ categories.join(" · ") }}
        </p>
        <h3 class="text-h3 leading-heading font-bold tracking-heading">
          <NuxtLinkLocale :to="project.path">{{ project.title }}</NuxtLinkLocale>
        </h3>
        <p class="mt-2 text-small text-text-secondary">{{ project.summary }}</p>
        <ul v-if="techs.length" class="mt-auto flex flex-wrap gap-2 pt-4">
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
      </div>
    </article>
  </li>
</template>
