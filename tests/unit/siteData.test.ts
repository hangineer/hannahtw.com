import { describe, expect, it } from "vitest"
import {
  validateNow,
  validateResume,
  validateSkills,
  validateTalks,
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
  details: [L("細項一", "Detail one"), L("細項二", "Detail two")],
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

  // 007 FR-4b、data-model「yml 語言欄位錯誤」：分別指出缺哪一邊
  it("缺語言欄位時錯誤訊息指出 .zh 或 .en", () => {
    expect(validateNow([{ ...ok, text: { zh: "書" } }])).toEqual([
      "data/now.yml [0].text.en：缺少英文",
    ])
    expect(validateNow([{ ...ok, text: { en: "Book" } }])).toEqual([
      "data/now.yml [0].text.zh：缺少中文",
    ])
    expect(validateNow([{ ...ok, text: undefined }])).toEqual([
      "data/now.yml [0].text.zh：缺少中文",
      "data/now.yml [0].text.en：缺少英文",
    ])
    expect(validateNow([{ ...ok, text: { zh: "書", en: "" } }])).toEqual([
      "data/now.yml [0].text.en：缺少英文",
    ])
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

  it("1～9 筆都可以，0 筆或 10 筆不行", () => {
    expect(validateServices(sixServices().slice(0, 1))).toEqual([])
    const nine = [...sixServices(), service(7), service(8), service(9)]
    expect(validateServices(nine)).toEqual([])
    expect(validateServices([])).toContain("data/services.yml：必須有 1～9 筆（目前 0 筆）")
    expect(validateServices([...nine, service(10)])).toContain(
      "data/services.yml：必須有 1～9 筆（目前 10 筆）",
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

  // 2026-12-30 服務視窗：data-model.md Service.details、Service.proofs、Proof.text、Proof.url
  const d = (n: number) => Array.from({ length: n }, (_, i) => L(`細項${i}`, `Detail ${i}`))
  const proof = (extra: Record<string, unknown> = {}) => ({ text: L("實績", "Proof"), ...extra })

  it("Service.details 需要 2～5 點", () => {
    expect(validateServices([service(1, { details: d(5) })])).toEqual([])
    expect(validateServices([service(1, { details: d(1) })])).toContain(
      "data/services.yml [0].details：需要 2～5 點（目前 1 點）",
    )
    expect(validateServices([service(1, { details: d(6) })])).toContain(
      "data/services.yml [0].details：需要 2～5 點（目前 6 點）",
    )
    expect(validateServices([service(1, { details: undefined })])).toContain(
      "data/services.yml [0].details：需要 2～5 點（目前 0 點）",
    )
  })

  it("Service.details 每點中文 ≤ 60 字、英文 ≤ 150 字元，兩個語系都要有", () => {
    const long = [L("字".repeat(61), "ok"), L("ok", "a".repeat(151))]
    const errors = validateServices([service(1, { details: long })])
    expect(errors).toContain("data/services.yml [0].details[0].zh：最多 60 字（目前 61）")
    expect(errors).toContain("data/services.yml [0].details[1].en：最多 150 字元（目前 151）")
    expect(
      validateServices([service(1, { details: [L("a", "b"), { zh: "只有中文" }] })])[0],
    ).toContain("data/services.yml [0].details[1].en")
  })

  it("Service.proofs 選填、0～5 點", () => {
    expect(validateServices([service(1)])).toEqual([])
    expect(validateServices([service(1, { proofs: [] })])).toEqual([])
    const five = Array.from({ length: 5 }, () => proof())
    expect(validateServices([service(1, { proofs: five })])).toEqual([])
    expect(validateServices([service(1, { proofs: [...five, proof()] })])).toContain(
      "data/services.yml [0].proofs：最多 5 點（目前 6 點）",
    )
  })

  it("Proof.text 需要 zh 與 en、有字數上限；Proof.url 選填，要 https://", () => {
    expect(
      validateServices([service(1, { proofs: [proof({ url: "https://example.com" })] })]),
    ).toEqual([])
    expect(
      validateServices([service(1, { proofs: [proof({ text: { zh: "只有中文" } })] })])[0],
    ).toContain("data/services.yml [0].proofs[0].text.en")
    expect(
      validateServices([service(1, { proofs: [proof({ text: L("字".repeat(61), "ok") })] })]),
    ).toContain("data/services.yml [0].proofs[0].text.zh：最多 60 字（目前 61）")
    expect(
      validateServices([service(1, { proofs: [proof({ url: "http://example.com" })] })]),
    ).toContain("data/services.yml [0].proofs[0].url：必須以 https:// 開頭")
  })
})

describe("validateTravel（TravelPlace）", () => {
  const tw = { code: "TW", cities: [L("台北", "Taipei")] }

  // specs/009-travel/spec.md FR-3a；data-model.md TravelPlace.code
  it("009-AC8 合法 ISO 代碼但不在洲別對照表時報錯，指出位置與要補的檔案", () => {
    const [err] = validateTravel([tw, { ...tw, code: "AQ" }])
    expect(err).toContain("data/travel.yml [1].code：AQ 不在洲別對照表")
    expect(err).toContain("modules/travel-geo.ts")
  })

  it("009-AC8 空陣列不報錯", () => {
    expect(validateTravel([])).toEqual([])
  })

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

// specs/003-about/data-model.md：Skill、Resume／WritingItem、Talk 的驗證規則
const skill = (extra: Record<string, unknown> = {}) => ({
  label: L("類別", "Category"),
  items: ["Vue 3", L("型別設計", "Type design")],
  ...extra,
})

describe("validateSkills（Skill）", () => {
  it("1 筆以上合法資料通過，沒有上限", () => {
    expect(validateSkills([skill()])).toEqual([])
    expect(validateSkills(Array.from({ length: 10 }, () => skill()))).toEqual([])
  })

  it("0 筆或沒有檔案時失敗（003-AC8）", () => {
    expect(validateSkills([])).toEqual(["data/skills.yml：至少要有 1 筆"])
    expect(validateSkills(undefined)).toEqual(["data/skills.yml：至少要有 1 筆"])
  })

  it("Skill.label 需要 zh 與 en，中文 ≤ 20 字、英文 ≤ 40 字元", () => {
    const errors = validateSkills([
      skill({ label: { zh: "類別" } }),
      skill({ label: L("字".repeat(21), "a".repeat(41)) }),
      skill(),
    ])
    expect(errors[0]).toContain("data/skills.yml [0].label")
    expect(errors[1]).toContain("[1].label.zh")
    expect(errors[2]).toContain("[1].label.en")
  })

  it("Skill.items 1～12 個，每個是字串或 { zh, en }，各 ≤ 40 字元", () => {
    const errors = validateSkills([
      skill({ items: [] }),
      skill({ items: Array.from({ length: 13 }, (_, i) => `T${i}`) }),
      skill({ items: ["a".repeat(41), L("字".repeat(41), "ok"), 3] }),
    ])
    expect(errors).toEqual([
      "data/skills.yml [0].items：至少 1 個",
      "data/skills.yml [1].items：最多 12 個（目前 13 個）",
      "data/skills.yml [2].items[0]：最多 40 字元（目前 41）",
      "data/skills.yml [2].items[1].zh：最多 40 字（目前 41）",
      "data/skills.yml [2].items[2]：必須是文字或 zh／en",
    ])
  })
})

const writing = (extra: Record<string, unknown> = {}) => ({
  title: L("系列", "Series"),
  url: "https://ithelp.ithome.com.tw/x",
  ...extra,
})

// specs/003-about/data-model.md：work 必填，其他欄位選填；years、title 已移除
const work = (extra: Record<string, unknown> = {}) => ({
  company: L("某公司", "Some Company"),
  role: L("前端工程師", "Frontend Engineer"),
  start: "2023-04",
  highlights: [L("成果一", "One"), L("成果二", "Two")],
  ...extra,
})
const baseResume = (extra: Record<string, unknown> = {}) => ({
  work: [work()],
  ...extra,
})

describe("validateResume（Resume、WritingItem）", () => {
  it("合法資料通過；沒有 writing 等於 0 筆；不認得的欄位不報錯", () => {
    expect(
      validateResume(baseResume({ writing: [writing({ note: L("佳作", "Award") })] })),
    ).toEqual([])
    expect(validateResume(baseResume({ other: [{ company: "x" }] }))).toEqual([])
  })

  // 003 research R18：006 的總年資、期望職位已移除，留著就報錯提醒刪除
  it("Resume.years、Resume.title 已移除，出現時報錯", () => {
    expect(validateResume(baseResume({ years: 6 }))).toEqual([
      "data/resume.yml years：已移除，請刪除這個欄位",
    ])
    expect(validateResume(baseResume({ title: L("前端工程師", "Frontend Engineer") }))).toEqual([
      "data/resume.yml title：已移除，請刪除這個欄位",
    ])
    expect(validateResume([])[0]).toBe("data/resume.yml：必須是物件")
  })

  it("Resume.writing 必須是清單", () => {
    expect(validateResume(baseResume({ writing: "x" }))).toEqual([
      "data/resume.yml writing：必須是清單",
    ])
  })

  it("WritingItem.year 已移除，出現時報錯；WritingItem.url 必須 https://", () => {
    const errors = validateResume(
      baseResume({
        writing: [writing({ year: 2025 }), writing({ url: "http://x" })],
      }),
    )
    expect(errors).toEqual([
      "data/resume.yml writing[0].year：已移除，請刪除（依檔案順序顯示）",
      "data/resume.yml writing[1].url：必須以 https:// 開頭",
    ])
  })

  it("WritingItem.title 必填；WritingItem.note 選填，兩者中文 ≤ 40 字、英文 ≤ 100 字元", () => {
    const errors = validateResume(
      baseResume({
        writing: [
          writing({ title: undefined }),
          writing({ title: L("字".repeat(41), "ok") }),
          writing({ note: L("ok", "a".repeat(101)) }),
        ],
      }),
    )
    expect(errors).toEqual([
      "data/resume.yml writing[0].title.zh：缺少中文",
      "data/resume.yml writing[0].title.en：缺少英文",
      "data/resume.yml writing[1].title.zh：最多 40 字（目前 41）",
      "data/resume.yml writing[2].note.en：最多 100 字元（目前 101）",
    ])
  })
})

describe("validateResume（WorkItem、CertificationItem、VolunteerItem）", () => {
  it("certifications、volunteer 省略時合法；完整資料合法", () => {
    expect(validateResume(baseResume())).toEqual([])
    expect(
      validateResume(
        baseResume({
          work: [work({ end: "2024-01" })],
          certifications: [
            { name: L("證照", "Cert"), issuer: L("單位", "Issuer"), date: "2024-05" },
            {
              name: L("證照", "Cert"),
              issuer: L("單位", "Issuer"),
              date: "2024-05",
              url: "https://x",
            },
          ],
          volunteer: [
            {
              name: L("COSCUP", "COSCUP"),
              role: L("志工", "Volunteer"),
              years: [2023, 2024],
              highlights: [L("說明一", "Point one"), L("說明二", "Point two")],
            },
          ],
        }),
      ),
    ).toEqual([])
  })

  it("Resume.work 至少 1 筆", () => {
    expect(validateResume(baseResume({ work: [] }))).toEqual(["data/resume.yml work：至少 1 筆"])
    expect(validateResume(baseResume({ work: undefined }))).toEqual([
      "data/resume.yml work：至少 1 筆",
    ])
  })

  it("WorkItem.company、WorkItem.role 必填", () => {
    expect(
      validateResume(baseResume({ work: [work({ company: undefined, role: L("", "x") })] })),
    ).toEqual([
      "data/resume.yml work[0].company.zh：缺少中文",
      "data/resume.yml work[0].company.en：缺少英文",
      "data/resume.yml work[0].role.zh：缺少中文",
    ])
  })

  it("WorkItem.url 選填，有填時必須是 https://", () => {
    expect(validateResume(baseResume({ work: [work({ url: "https://example.com" })] }))).toEqual([])
    expect(validateResume(baseResume({ work: [work({ url: "http://example.com" })] }))).toEqual([
      "data/resume.yml work[0].url：必須以 https:// 開頭",
    ])
  })

  it("WorkItem.start、WorkItem.end 是合法的 YYYY-MM，end 不可早於 start", () => {
    expect(
      validateResume(
        baseResume({
          work: [
            work({ start: "2023-13" }),
            work({ start: 2023 }),
            work({ start: "2023-04", end: "2023-03" }),
            work({ end: "2024-1" }),
          ],
        }),
      ),
    ).toEqual([
      "data/resume.yml work[0].start：2023-13 不是有效的 YYYY-MM",
      "data/resume.yml work[1].start：2023 不是有效的 YYYY-MM",
      "data/resume.yml work[2].end：不可早於 start",
      "data/resume.yml work[3].end：2024-1 不是有效的 YYYY-MM",
    ])
  })

  it("WorkItem.highlights 2～5 點，每點中文 ≤ 80 字、英文 ≤ 200 字元", () => {
    const five = [1, 2, 3, 4, 5].map((i) => L(`成果${i}`, `H${i}`))
    expect(validateResume(baseResume({ work: [work({ highlights: five })] }))).toEqual([])
    expect(
      validateResume(
        baseResume({
          work: [
            work({ highlights: [L("一", "one")] }),
            work({ highlights: [...five, L("六", "six")] }),
            work({ highlights: [L("字".repeat(81), "ok"), L("ok", "ok")] }),
          ],
        }),
      ),
    ).toEqual([
      "data/resume.yml work[0].highlights：需要 2～5 點（目前 1 點）",
      "data/resume.yml work[1].highlights：需要 2～5 點（目前 6 點）",
      "data/resume.yml work[2].highlights[0].zh：最多 80 字（目前 81）",
    ])
  })

  it("CertificationItem：name、issuer 必填，date 是 YYYY-MM，url 選填但必須 https://", () => {
    expect(
      validateResume(
        baseResume({
          certifications: [
            { issuer: L("單位", "Issuer"), date: "2024-05" },
            { name: L("證照", "Cert"), issuer: L("單位", "Issuer"), date: "2024-00" },
            {
              name: L("證照", "Cert"),
              issuer: L("單位", "Issuer"),
              date: "2024-05",
              url: "http://x",
            },
          ],
        }),
      ),
    ).toEqual([
      "data/resume.yml certifications[0].name.zh：缺少中文",
      "data/resume.yml certifications[0].name.en：缺少英文",
      "data/resume.yml certifications[1].date：2024-00 不是有效的 YYYY-MM",
      "data/resume.yml certifications[2].url：必須以 https:// 開頭",
    ])
    expect(validateResume(baseResume({ certifications: "x" }))).toEqual([
      "data/resume.yml certifications：必須是清單",
    ])
  })

  it("VolunteerItem：years 至少 1 個、2000～2100 的整數、不可重複；highlights 選填 1～5 點，每點中文 ≤ 80 字；note 已停用", () => {
    const v = (extra: Record<string, unknown>) => ({
      name: L("COSCUP", "COSCUP"),
      role: L("志工", "Volunteer"),
      years: [2024],
      ...extra,
    })
    expect(
      validateResume(
        baseResume({
          volunteer: [
            v({ years: [] }),
            v({ years: [1999] }),
            v({ years: [2023, 2023] }),
            v({ highlights: [L("字".repeat(81), "ok")] }),
            v({ role: undefined }),
            v({ highlights: [] }),
            v({ note: L("說明", "Note") }),
          ],
        }),
      ),
    ).toEqual([
      "data/resume.yml volunteer[0].years：至少 1 個",
      "data/resume.yml volunteer[1].years[0]：必須是 2000～2100 的整數",
      "data/resume.yml volunteer[2].years：年份重複（2023）",
      "data/resume.yml volunteer[3].highlights[0].zh：最多 80 字（目前 81）",
      "data/resume.yml volunteer[4].role.zh：缺少中文",
      "data/resume.yml volunteer[4].role.en：缺少英文",
      "data/resume.yml volunteer[5].highlights：需要 1～5 點",
      "data/resume.yml volunteer[6].note：已改用 highlights（清單，每點一行）",
    ])
  })
})

const talk = (extra: Record<string, unknown> = {}) => ({
  date: "2026-06-29",
  event: L("研討會", "Conference"),
  title: L("題目", "Topic"),
  ...extra,
})

describe("validateTalks（Talk）", () => {
  it("合法資料與空清單都通過", () => {
    expect(
      validateTalks([talk({ links: [{ label: L("簡報", "Slides"), url: "https://x" }] })]),
    ).toEqual([])
    expect(validateTalks([])).toEqual([])
    expect(validateTalks(null)).toEqual([])
  })

  it("Talk.date 必須是存在的 YYYY-MM-DD", () => {
    expect(validateTalks([talk({ date: "2026-02-30" })])).toEqual([
      "data/talks.yml [0].date：2026-02-30 不是有效日期",
    ])
    expect(validateTalks([talk({ date: "2026/06/29" })])[0]).toContain("[0].date")
  })

  it("Talk.event 中文 ≤ 40 字、Talk.title 中文 ≤ 60 字", () => {
    const errors = validateTalks([
      talk({ event: L("字".repeat(41), "ok"), title: L("字".repeat(61), "ok") }),
    ])
    expect(errors).toEqual([
      "data/talks.yml [0].event.zh：最多 40 字（目前 41）",
      "data/talks.yml [0].title.zh：最多 60 字（目前 61）",
    ])
  })

  it("Talk.links 的 label 中文 ≤ 10 字，url 必須 https://", () => {
    const errors = validateTalks([
      talk({ links: [{ label: L("字".repeat(11), "ok"), url: "http://x" }] }),
      talk({ links: "x" }),
    ])
    expect(errors).toEqual([
      "data/talks.yml [0].links[0].label.zh：最多 10 字（目前 11）",
      "data/talks.yml [0].links[0].url：必須以 https:// 開頭",
      "data/talks.yml [1].links：必須是清單",
    ])
  })
})
