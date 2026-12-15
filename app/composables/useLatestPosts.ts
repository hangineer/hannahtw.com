/** 目前語系最新的 3 篇文章（首頁、關於我共用）；草稿（draft: true）不列入 */
export async function useLatestPosts() {
  const { lang } = useSiteLang()
  const { data } = await useAsyncData(
    () => `latest-posts-${lang.value}`,
    () =>
      queryCollection(lang.value === "en" ? "blog_en" : "blog_zh")
        .where("draft", "=", false)
        .order("date", "DESC")
        .limit(3)
        .select("path", "title", "date", "tags", "external")
        .all(),
    { watch: [lang] },
  )
  return { posts: computed(() => data.value ?? []) }
}
