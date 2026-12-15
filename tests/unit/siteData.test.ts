import { describe, expect, it } from "vitest"
import {
  validateNow,
  validateServices,
  validateTags,
  validateTravel,
} from "../../modules/site-data"

// specs/002-home/data-model.md：NowItem、Service、TravelPlace、Tag 的驗證規則
const L = (zh: string, en: string) => ({ zh, en })

const service = (i: number, extra: Record<string, unknown> = {}) => ({
  id: `service-${i}`,
  title: L(`服務${i}`, `Service ${i}`),
  description: L("說明", "Description"),
  icon: "mentoring",
  action: "mailto",
  ...extra,
})
const sixServices = () => [1, 2, 3, 4, 5, 6].map((i) => service(i))

describe("validateNow（NowItem）", () => {
  const ok = { type: "reading", text: L("原子習慣", "Atomic Habits"), updatedAt: "2026-12-01" }

  it("合法資料與空清單都通過", () => {
    expect(validateNow([ok])).toEqual([])
    expect(validateNow([])).toEqual([])
  })

  it("不是清單時失敗", () => {
    expect(validateNow({})).toEqual(["data/now.yml：必須是清單"])
  })

  it("NowItem.type 只能是 reading、travel、learning", () => {
    const errors = validateNow([ok, { ...ok, type: "watching" }])
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("data/now.yml [1].type")
  })

  it("NowItem.text 需要 zh 與 en", () => {
    expect(validateNow([{ ...ok, text: { zh: "書" } }])[0]).toContain("data/now.yml [0].text")
  })

  it("NowItem.text 長度：中文 ≤ 20 字、英文 ≤ 48 字元", () => {
    expect(validateNow([{ ...ok, text: L("字".repeat(21), "a") }])[0]).toContain("[0].text.zh")
    expect(validateNow([{ ...ok, text: L("字", "a".repeat(49)) }])[0]).toContain("[0].text.en")
    expect(validateNow([{ ...ok, text: L("字".repeat(20), "a".repeat(48)) }])).toEqual([])
  })

  it("NowItem.updatedAt 必須是合法的 YYYY-MM-DD", () => {
    expect(validateNow([{ ...ok, updatedAt: "2026/12/01" }])[0]).toContain("[0].updatedAt")
    expect(validateNow([{ ...ok, updatedAt: "2026-02-30" }])[0]).toContain("[0].updatedAt")
  })
})

describe("validateServices（Service）", () => {
  it("6 筆合法資料通過", () => {
    expect(validateServices(sixServices())).toEqual([])
  })

  it("必須剛好 6 筆", () => {
    expect(validateServices(sixServices().slice(0, 5))).toContain(
      "data/services.yml：必須剛好 6 筆（目前 5 筆）",
    )
  })

  it("Service.id 小寫英文與 -，不可重複", () => {
    const list = sixServices()
    list[1] = service(2, { id: "Bad_ID" })
    expect(validateServices(list)[0]).toContain("data/services.yml [1].id")
    const dup = sixServices()
    dup[2] = service(3, { id: "service-1" })
    expect(validateServices(dup)[0]).toContain("[2].id：重複")
  })

  it("Service.title、Service.description 需要 zh 與 en", () => {
    const list = sixServices()
    list[0] = service(1, { title: { zh: "a" }, description: { en: "b" } })
    const errors = validateServices(list)
    expect(errors.some((e) => e.includes("[0].title"))).toBe(true)
    expect(errors.some((e) => e.includes("[0].description"))).toBe(true)
  })

  it("Service.icon 只能是固定名稱", () => {
    const list = sixServices()
    list[3] = service(4, { icon: "rocket" })
    expect(validateServices(list)[0]).toContain("[3].icon")
  })

  it("Service.action 只能是 mailto 或 url", () => {
    const list = sixServices()
    list[2] = service(3, { action: "tel" })
    expect(validateServices(list)[0]).toContain("[2].action：只能是 mailto 或 url")
  })

  it("Service.url：action 為 url 時必填且 https://；mailto 時不可填", () => {
    const a = sixServices()
    a[1] = service(2, { action: "url" })
    expect(validateServices(a)[0]).toContain("[1].url：action 為 url 時必填")
    const b = sixServices()
    b[1] = service(2, { action: "url", url: "http://example.com" })
    expect(validateServices(b)[0]).toContain("[1].url：必須以 https:// 開頭")
    const c = sixServices()
    c[1] = service(2, { url: "https://example.com" })
    expect(validateServices(c)[0]).toContain("[1].url：action 為 mailto 時不可填")
  })
})

describe("validateTravel（TravelPlace）", () => {
  const tw = { code: "TW", cities: [L("台北", "Taipei")] }

  it("合法資料通過", () => {
    expect(
      validateTravel([
        tw,
        {
          code: "JP",
          cities: [L("東京", "Tokyo")],
          links: [{ label: L("IG", "IG"), url: "https://instagram.com/p/x" }],
        },
      ]),
    ).toEqual([])
  })

  it("TravelPlace.code 必須是 ISO 3166-1 alpha-2 大寫且不重複", () => {
    expect(validateTravel([tw, { ...tw, code: "XX" }])[0]).toContain(
      "data/travel.yml [1].code：不是 ISO 3166-1 alpha-2",
    )
    expect(validateTravel([{ ...tw, code: "jp" }])[0]).toContain("[0].code")
    expect(validateTravel([tw, tw])[0]).toContain("[1].code：重複")
  })

  it("TravelPlace.cities 至少一個，每個都要 zh 與 en", () => {
    expect(validateTravel([{ code: "JP", cities: [] }])[0]).toContain("[0].cities")
    expect(validateTravel([{ code: "JP", cities: [{ zh: "東京" }] }])[0]).toContain("[0].cities[0]")
  })

  it("TravelPlace.links 的 url 必須 https://", () => {
    expect(
      validateTravel([{ ...tw, links: [{ label: L("IG", "IG"), url: "http://x" }] }])[0],
    ).toContain("[0].links[0].url")
  })
})

describe("validateTags（Tag）", () => {
  it("合法資料通過", () => {
    expect(validateTags([{ id: "vue", name: L("Vue", "Vue") }])).toEqual([])
  })

  it("Tag.id 英文小寫且不重複；Tag.name 需要 zh 與 en", () => {
    expect(validateTags([{ id: "Vue", name: L("Vue", "Vue") }])[0]).toContain("[0].id")
    expect(
      validateTags([
        { id: "vue", name: L("Vue", "Vue") },
        { id: "vue", name: L("Vue", "Vue") },
      ])[0],
    ).toContain("[1].id：重複")
    expect(validateTags([{ id: "vue", name: { zh: "Vue" } }])[0]).toContain("[0].name")
  })
})
