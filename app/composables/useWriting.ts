import resume from "#resume"

/** 取得 data/resume.yml 的寫作清單（已依年份新到舊排序）（003 關於我） */
export function useWriting() {
  return { items: sortWriting(resume.writing ?? []), ...useSiteLang() }
}
