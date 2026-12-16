import { describe, expect, it } from "vitest"
import type { TravelPlace } from "../../modules/site-data"
import {
  countCities,
  countVisited,
  groupByContinent,
  visibleCities,
} from "../../app/utils/travel"
import type { Continent } from "../../app/utils/travel"

// specs/002-home/data-model.md「計算」（009 FR-1）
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

// specs/009-travel/data-model.md「統計」「分組」（FR-1、FR-3a、FR-7a）
describe("countCities", () => {
  it("所有地點的城市數加總，含台灣", () => {
    const two = [
      { zh: "甲", en: "A" },
      { zh: "乙", en: "B" },
    ]
    expect(countCities([{ code: "TW", cities: two }, place("JP")])).toBe(3)
    expect(countCities([])).toBe(0)
  })
})

describe("groupByContinent", () => {
  const continents: Record<string, Continent> = {
    TW: "asia",
    JP: "asia",
    TH: "asia",
    VN: "asia",
    US: "north-america",
    FR: "europe",
    BR: "south-america",
  }
  const of = (code: string) => continents[code]!
  const order = (places: TravelPlace[]) =>
    groupByContinent(places, of).map((g) => [g.continent, g.places.map((p) => p.code)])

  it("009-AC3：亞洲 3、北美 1、歐洲 1 → 亞洲、歐洲、北美", () => {
    expect(order(["US", "JP", "FR", "TH", "VN"].map(place))).toEqual([
      ["asia", ["JP", "TH", "VN"]],
      ["europe", ["FR"]],
      ["north-america", ["US"]],
    ])
  })

  it("台灣固定在亞洲第一個，但不計入洲的國家數", () => {
    // 亞洲只有台灣 + 日本（1 國），歐洲 1 國 → 相同時依固定順序，亞洲在前
    expect(order(["FR", "JP", "TW"].map(place))).toEqual([
      ["asia", ["TW", "JP"]],
      ["europe", ["FR"]],
    ])
    // 亞洲 0 國（只有台灣），南美 1 國 → 南美在前
    expect(order(["TW", "BR"].map(place))).toEqual([
      ["south-america", ["BR"]],
      ["asia", ["TW"]],
    ])
  })

  it("只有台灣時照樣輸出亞洲", () => {
    expect(order([place("TW")])).toEqual([["asia", ["TW"]]])
  })

  it("沒有台灣時不會多出台灣（FR-7a）", () => {
    expect(order([place("JP")])).toEqual([["asia", ["JP"]]])
  })

  it("沒有地點時回傳空陣列；不輸出空的洲", () => {
    expect(order([])).toEqual([])
  })
})

// specs/009-travel/spec.md FR-3
describe("visibleCities", () => {
  it("只有一座城市且和國名相同時不顯示", () => {
    expect(visibleCities("香港", ["香港"])).toEqual([])
    expect(visibleCities("Hong Kong", ["Hong Kong"])).toEqual([])
  })

  it("城市名和國名不同時照常顯示", () => {
    expect(visibleCities("日本", ["東京"])).toEqual(["東京"])
  })

  it("有多座城市時全部顯示，即使其中一座和國名相同", () => {
    expect(visibleCities("新加坡", ["新加坡", "聖淘沙"])).toEqual(["新加坡", "聖淘沙"])
  })
})
