<script setup lang="ts">
// 一張作品卡片：封面、名稱、一句說明、技術標籤。關於我的精選作品與 005 作品列表共用。
// 只有名稱是連結（整張卡片不是連結），因為 005 之後技術標籤也會變成可以點的連結。
// 技術標籤目前只顯示文字；005 會改成「這個標籤有文章時連到 /blog?tag=…」。
import tagList from "#tags"

export type ProjectSummary = {
  path: string
  title: string
  summary: string
  cover: string
  coverAlt: string
  tech: string[]
  order: number
  period: string
  featured?: boolean
}

const props = defineProps<{ project: ProjectSummary }>()
const { pick } = useSiteLang()

const techNames = computed(() =>
  props.project.tech.map((id) => {
    const tag = tagList.find((tg) => tg.id === id)
    return tag ? pick(tag.name) : id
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
        <h3 class="text-h3 leading-heading font-bold tracking-heading">
          <NuxtLinkLocale :to="project.path">{{ project.title }}</NuxtLinkLocale>
        </h3>
        <p class="mt-2 text-small text-text-secondary">{{ project.summary }}</p>
        <ul v-if="techNames.length" class="mt-auto flex flex-wrap gap-2 pt-4">
          <li
            v-for="name in techNames"
            :key="name"
            class="rounded-sm bg-accent-subtle px-2 py-0.5 font-mono text-caption text-text"
          >
            {{ name }}
          </li>
        </ul>
      </div>
    </article>
  </li>
</template>
