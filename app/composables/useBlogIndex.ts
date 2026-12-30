import type { BlogPostSummary } from "../components/PostListItem.vue"

/**
 * 目前語系全部文章的摘要，日期新到舊（specs/004-blog/research.md R2）。
 * 列表的分頁、標籤篩選、文章頁的相關文章都用這一份資料。
 * 預先產生時結果寫進每頁的 payload，瀏覽器直接讀，不會在瀏覽器端查詢（008 FR-7a）。
 * 草稿只在 pnpm dev 出現（004 FR-12）。
 */
export async function useBlogIndex() {
  // 語系在建立時固定，不監看（理由見 useLatestPosts）
  const lang = useSiteLang().lang.value
  const { data } = await useAsyncData(`blog-index-${lang}`, () => {
    let q = queryCollection(lang === "en" ? "blog_en" : "blog_zh")
    if (!import.meta.dev) q = q.where("draft", "=", false)
    return q.select("path", "title", "description", "date", "tags", "external", "draft", "readingTime", "cover").all()
  })
  const posts = computed<BlogPostSummary[]>(() =>
    [...(data.value ?? [])].sort(
      (a, b) => String(b.date).localeCompare(String(a.date)) || a.path.localeCompare(b.path),
    ) as BlogPostSummary[],
  )
  return { posts }
}
