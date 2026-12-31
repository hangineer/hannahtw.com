import type { NowItem, NowType } from "../../modules/site-data"

const ORDER: NowType[] = ["reading", "travel", "learning"]

/**
 * 從 data/now.yml 挑出要顯示的近況（首頁泡泡用）：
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
