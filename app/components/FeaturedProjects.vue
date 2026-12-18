<script setup lang="ts">
// 關於我的「精選作品」：最多 3 張作品卡片 +「看全部作品 →」。
// 要顯示哪幾個由頁面用 pickFeatured 挑好；0 個時整個區塊不顯示。
// 卡片在手機 1 欄、平板 2 欄、桌機 3 欄。
import type { ProjectSummary } from "./ProjectCard.vue"

// linkedTags：目前語系有文章的標籤，技術標籤在裡面時是連結（005 FR-9）
defineProps<{ projects: ProjectSummary[]; linkedTags?: ReadonlySet<string> }>()
const { t } = useI18n()
</script>

<template>
  <section
    v-if="projects.length"
    aria-labelledby="projects-title"
    class="mx-auto max-w-5xl px-4 py-12"
  >
    <div class="flex items-baseline justify-between gap-4">
      <h2 id="projects-title" class="text-h2 leading-heading font-bold tracking-heading">
        {{ t("about.projects.title") }}
      </h2>
      <NuxtLinkLocale to="/projects" class="shrink-0 text-small">{{
        t("about.projects.all")
      }}</NuxtLinkLocale>
    </div>
    <ul class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <ProjectCard v-for="p in projects" :key="p.path" :project="p" :linked-tags="linkedTags" />
    </ul>
  </section>
</template>
