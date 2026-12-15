import resume from "#resume"

/** 取得 data/resume.yml 的寫作清單（已依年份新到舊排序）；003 關於我與 006 經歷頁共用 */
export function useWriting() {
  return { items: sortWriting(resume.writing ?? []), ...useSiteLang() }
}
