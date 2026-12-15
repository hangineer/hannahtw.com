import type { NowItem, NowType } from "../../modules/site-data"

const ORDER: NowType[] = ["reading", "travel", "learning"]

/**
 * 從 data/now.yml 挑出要顯示的近況（首頁泡泡與關於我頁 共用）：
 * reading、travel、learning 每一類只取日期最新的一筆（同一天就取檔案裡比較前面的），
 * 再依「reading → travel → learning」排好；某一類沒有資料就跳過。
 */
export function pickNowItems(items: readonly NowItem[]): NowItem[] {
  const latest = new Map<NowType, NowItem>()
  for (const item of items) {
    const current = latest.get(item.type)
    if (!current || item.updatedAt > current.updatedAt) latest.set(item.type, item)
  }
  return ORDER.flatMap((type) => latest.get(type) ?? [])
}

/** 每一類近況前面的 emoji（只是裝飾，畫面上加 aria-hidden） */
export const NOW_EMOJI: Record<NowType, string> = { reading: "📖", travel: "✈️", learning: "🌱" }

const EN_MONTH = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

/**
 * 關於我「最近在做的事」每一行後面的更新月份：中文「2026 年 12 月」、英文「Dec 2026」。
 * 一律用 UTC 解讀日期：yml 裡的 2026-12-01 代表 UTC 午夜，用本地時區的話，
 * 美洲的訪客會看到上個月。datetime 給 <time datetime> 用，格式是 2026-12。
 */
export function formatNowMonth(date: string | Date, locale: "zh-TW" | "en") {
  const d = typeof date === "string" ? new Date(`${date.slice(0, 10)}T00:00:00Z`) : date
  const year = d.getUTCFullYear()
  const month = d.getUTCMonth() + 1
  return {
    text: locale === "en" ? EN_MONTH.format(d) : `${year} 年 ${month} 月`,
    datetime: `${year}-${String(month).padStart(2, "0")}`,
  }
}
