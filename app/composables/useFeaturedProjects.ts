import type { ProjectSummary } from "../components/ProjectCard.vue"

/** 目前語系的精選作品（featured: true），依 order、期間排好，最多 3 個 */
export async function useFeaturedProjects() {
  const { lang } = useSiteLang()
  const { data } = await useAsyncData(
    () => `featured-projects-${lang.value}`,
    () =>
      queryCollection(lang.value === "en" ? "projects_en" : "projects_zh")
        .where("featured", "=", true)
        .select(
          "path",
          "title",
          "summary",
          "cover",
          "coverAlt",
          "tech",
          "order",
          "period",
          "featured",
        )
        .all(),
    { watch: [lang] },
  )
  const all = computed<ProjectSummary[]>(() => data.value ?? [])
  return { all, projects: computed(() => pickFeatured(all.value)) }
}
