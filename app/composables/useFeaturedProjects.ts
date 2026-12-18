import type { ProjectSummary } from "../components/ProjectCard.vue"
import { tagsWithPosts } from "../utils/blog"

/**
 * 目前語系的精選作品（featured: true），依 order、期間排好，最多 3 個；
 * linkedTags 是有文章的標籤（技術標籤在裡面時是連結，005 FR-9）。
 * 只查文章的 tags 欄位、寫在這裡，關於我頁就不必多下載 useBlogIndex 的 chunk（005 research R10）。
 */
export async function useFeaturedProjects() {
  const lang = useSiteLang().lang.value
  // 兩個查詢同時發出再一起等：連續 await 兩次 useAsyncData，第二次會失去 Nuxt context
  const projectsReq = useAsyncData(
    `featured-projects-${lang}`,
    () =>
      queryCollection(lang === "en" ? "projects_en" : "projects_zh")
        .where("featured", "=", true)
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
  const tagsReq = useAsyncData(`blog-tags-${lang}`, () => {
    let q = queryCollection(lang === "en" ? "blog_en" : "blog_zh")
    // 草稿只在 pnpm dev 出現（同 useBlogIndex）
    if (!import.meta.dev) q = q.where("draft", "=", false)
    return q.select("tags").all()
  })
  const [{ data }, { data: tagRows }] = await Promise.all([projectsReq, tagsReq])
  const all = computed<ProjectSummary[]>(() => data.value ?? [])
  const linkedTags = computed(() => tagsWithPosts(tagRows.value ?? []))
  return { all, projects: computed(() => pickFeatured(all.value)), linkedTags }
}
