import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { parse } from "yaml"
import { CONTINENT, CONTINENT_ORDER, countryName } from "../../modules/travel-geo"

// specs/009-travel/data-model.md「TravelGeo」「規格常數」（FR-3、FR-3a）
const codes = (file: string) =>
  ((parse(readFileSync(file, "utf8")) ?? []) as { code: string }[]).map((p) => p.code)

describe("countryName", () => {
  it("覆寫表優先：香港、澳門用短名稱", () => {
    expect(countryName("HK")).toEqual({ zh: "香港", en: "Hong Kong" })
    expect(countryName("MO")).toEqual({ zh: "澳門", en: "Macau" })
  })

  it("其他用 Intl.DisplayNames 的繁中與英文", () => {
    expect(countryName("TW")).toEqual({ zh: "台灣", en: "Taiwan" })
    expect(countryName("TH").zh).toBe("泰國")
    expect(countryName("US").zh).toBe("美國")
  })

  it("不會出現簡體或「省」", () => {
    for (const code of Object.keys(CONTINENT)) {
      const { zh, en } = countryName(code)
      expect(zh).not.toMatch(/国|湾|省/)
      expect(en).not.toMatch(/Province of/)
    }
  })
})

describe("CONTINENT", () => {
  it("收錄 data/travel.yml 與測試資料的所有代碼", () => {
    const all = [
      ...codes("data/travel.yml"),
      ...codes("tests/fixtures/data/travel.yml"),
      ...codes("tests/fixtures/data/travel-multi.yml"),
    ]
    expect(all.filter((c) => !(c in CONTINENT))).toEqual([])
  })

  it("跨洲國家依註明的洲", () => {
    expect(CONTINENT.TR).toBe("asia")
    expect(CONTINENT.RU).toBe("europe")
  })

  it("值都在固定順序裡", () => {
    for (const c of Object.values(CONTINENT)) expect(CONTINENT_ORDER).toContain(c)
  })
})
