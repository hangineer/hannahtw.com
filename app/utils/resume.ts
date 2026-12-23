import type { CertificationItem, VolunteerItem, WorkItem } from "../../modules/site-data"

// 經歷頁的排序與顯示（specs/006-resume/research.md R3）

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** YYYY-MM 轉成畫面上的年月：中文 2023/04、英文 Apr 2023 */
export function formatYearMonth(ym: string, lang: "zh" | "en"): string {
  const [year, month] = ym.split("-")
  return lang === "en" ? `${MONTHS[Number(month) - 1]} ${year}` : `${year}/${month}`
}

/** 工作經歷：依開始年月新到舊；開始年月相同時，目前在職（沒有 end）的在前 */
export function sortWork<T extends Pick<WorkItem, "start" | "end">>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) => b.start.localeCompare(a.start) || Number(!!a.end) - Number(!!b.end),
  )
}

/** 證照：依取得年月新到舊 */
export function sortCertifications<T extends Pick<CertificationItem, "date">>(
  items: readonly T[],
): T[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date))
}

/** 志工經歷：依最近一次參與的年份新到舊 */
export function sortVolunteer<T extends Pick<VolunteerItem, "years">>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => Math.max(...b.years) - Math.max(...a.years))
}

/** 志工參與年份：由大到小（近到遠），中文用「、」、英文用「, 」 */
export function formatVolunteerYears(years: readonly number[], lang: "zh" | "en"): string {
  return [...years].sort((a, b) => b - a).join(lang === "en" ? ", " : "、")
}
