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

<script setup lang="ts">
import type { ProjectSummary } from "./ProjectCard.vue"

defineProps<{ projects: ProjectSummary[]; linkedTags?: ReadonlySet<string> }>()

const { t } = useI18n()
</script>
