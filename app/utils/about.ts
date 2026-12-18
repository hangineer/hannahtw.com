import type { Talk, WritingItem } from "../../modules/site-data"

// 關於我的「寫作」「內外部演講」排序（specs/003-about/data-model.md）。
// 都是新的在前；同一年（同一天）維持檔案裡的順序。回傳新陣列，不改動原本的資料。

/** 寫作：依年份由新到舊（006 經歷頁共用） */
export function sortWriting<T extends Pick<WritingItem, "year">>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => b.year - a.year)
}

/** 內外部演講：依日期（YYYY-MM-DD）由新到舊 */
export function sortTalks<T extends Pick<Talk, "date">>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date))
}
