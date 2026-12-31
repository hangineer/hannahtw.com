import type { CertificationItem, VolunteerItem, WorkItem } from "../../modules/site-data"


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

/**
 * 志工參與年份：連續的年份合併成「最小–最大」，各段由新到舊，中文用「、」、英文用「, 」。
 * 例：[2021, 2023, 2024, 2025] → 2023–2025、2021（specs/003-about data-model「年份顯示」）
 */
export function formatVolunteerYears(years: readonly number[], lang: "zh" | "en"): string {
  const sorted = [...years].sort((a, b) => b - a)
  const ranges: [number, number][] = []
  for (const y of sorted) {
    const last = ranges.at(-1)
    if (last && last[0] - 1 === y) last[0] = y
    else ranges.push([y, y])
  }
  return ranges
    .map(([from, to]) => (from === to ? `${from}` : `${from}–${to}`))
    .join(lang === "en" ? ", " : "、")
}
