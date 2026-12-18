import type { ProjectSummary } from "../components/ProjectCard.vue"
import { compareProjects } from "../utils/project"

/**
 * 目前語系全部作品的摘要，依 compareProjects 排好（specs/005-projects/research.md R2）。
 * 列表、類別篩選、詳細頁的上一個／下一個都用這一份資料。
 * 預先產生時結果寫進 payload，瀏覽器直接讀，不會在瀏覽器端查詢（008 FR-7a）。
 */
export async function useProjectIndex() {
  // 語系在建立時固定，不監看（理由見 useLatestPosts）
  const lang = useSiteLang().lang.value
  const { data } = await useAsyncData(`project-index-${lang}`, () =>
    queryCollection(lang === "en" ? "projects_en" : "projects_zh")
      .select(
        "path",
        "title",
        "summary",
        "cover",
        "coverAlt",
        "category",
        "tech",
        "order",
        "period",
        "featured",
      )
      .all(),
  )
  const projects = computed<ProjectSummary[]>(() => [...(data.value ?? [])].sort(compareProjects))
  return { projects }
}
