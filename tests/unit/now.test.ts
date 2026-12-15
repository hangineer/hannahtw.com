import { describe, expect, it } from "vitest"
import type { NowItem } from "../../modules/site-data"
import { pickNowItems } from "../../app/utils/now"

// specs/002-home/data-model.md「選取規則」（FR-6、FR-6a）
const item = (type: NowItem["type"], zh: string, updatedAt: string): NowItem => ({
  type,
  text: { zh, en: zh },
  updatedAt,
})

describe("pickNowItems", () => {
  it("每類取 updatedAt 最新的一筆", () => {
    const result = pickNowItems([
      item("reading", "舊書", "2026-10-01"),
      item("reading", "新書", "2026-12-01"),
    ])
    expect(result.map((i) => i.text.zh)).toEqual(["新書"])
  })

  it("日期相同時取檔案中較前面的那筆", () => {
    const result = pickNowItems([
      item("reading", "前", "2026-12-01"),
      item("reading", "後", "2026-12-01"),
    ])
    expect(result.map((i) => i.text.zh)).toEqual(["前"])
  })

  it("依 reading → travel → learning 排序", () => {
    const result = pickNowItems([
      item("learning", "學", "2026-12-10"),
      item("travel", "去", "2026-12-05"),
      item("reading", "讀", "2026-01-01"),
    ])
    expect(result.map((i) => i.type)).toEqual(["reading", "travel", "learning"])
  })

  it("沒有資料的類別跳過", () => {
    const result = pickNowItems([
      item("learning", "學", "2026-12-10"),
      item("reading", "讀", "2026-01-01"),
    ])
    expect(result.map((i) => i.type)).toEqual(["reading", "learning"])
  })

  it("0 筆回傳空陣列", () => {
    expect(pickNowItems([])).toEqual([])
  })
})
