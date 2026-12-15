import { describe, expect, it } from "vitest"
import type { TravelPlace } from "../../modules/site-data"
import { TRAVEL_LINK, countVisited } from "../../app/utils/travel"

// specs/002-home/data-model.md「計算」（FR-15；009 FR-1）
const place = (code: string): TravelPlace => ({ code, cities: [{ zh: "城", en: "City" }] })

describe("countVisited", () => {
  it("台灣（TW）不計入", () => {
    expect(countVisited([place("TW"), place("JP")])).toBe(1)
  })

  it("香港、澳門各算一個地區", () => {
    expect(countVisited([place("TW"), place("JP"), place("HK"), place("MO")])).toBe(3)
  })

  it("只有台灣時為 0", () => {
    expect(countVisited([place("TW")])).toBe(0)
    expect(countVisited([])).toBe(0)
  })

  it("重複代碼只算一次", () => {
    expect(countVisited([place("JP"), place("JP")])).toBe(1)
  })
})

describe("TRAVEL_LINK", () => {
  it("V1.1 前不連出去（生活頁上線後改成 /life）", () => {
    expect(TRAVEL_LINK).toBeNull()
  })
})
