<script setup lang="ts">
// 作品列表（/projects 與 E2E 測試頁 /__e2e/projects/empty 共用，specs/005-projects/contracts §2、research R3、R8）：
// 全部作品的卡片 + 空狀態。不提供類別篩選，卡片上顯示類別（research R3、R10：篩選用的 ToggleGroup 會讓全站 JS 超過上限）。
import type { ProjectSummary } from "./ProjectCard.vue"

defineProps<{ projects: ProjectSummary[]; linkedTags?: ReadonlySet<string> }>()

const { t } = useI18n()
</script>

<template>
  <section aria-labelledby="project-list-title" class="mt-8">
    <h2 id="project-list-title" class="sr-only">{{ t("projects.listTitle") }}</h2>
    <ul
      v-if="projects.length"
      data-testid="project-list"
      class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      <ProjectCard
        v-for="p in projects"
        :key="p.path"
        :project="p"
        :linked-tags="linkedTags"
        show-category
      />
    </ul>
    <p v-else data-testid="project-empty" class="py-8 text-text-secondary">
      {{ t("projects.empty") }}
    </p>
  </section>
</template>
