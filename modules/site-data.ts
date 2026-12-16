// 建置時讀取並檢查 data/ 底下的近況、服務卡片、旅行足跡、標籤、興趣卡片五個檔案。
// 資料寫錯（例如少填英文、日期格式不對）就讓建置失敗，並指出是哪個檔案的第幾筆、哪個欄位，
// 免得錯誤的內容被部署上線。檢查通過後，元件用 import now from "#now" 這種方式取得資料。
// 跑 E2E 測試時（E2E_FIXTURES=1），有 fixture 的來源改讀 tests/fixtures/data/ 底下的測試資料。
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { addTemplate, addTypeTemplate, defineNuxtModule } from "@nuxt/kit"
import countries from "i18n-iso-countries"
import { parse } from "yaml"
import type { Localized } from "./profile-schema"
import { CONTINENT } from "./travel-geo"

export type NowType = "reading" | "travel" | "learning"
export type NowItem = { type: NowType; text: Localized; updatedAt: string }

export const SERVICE_ICONS = [
  "mentoring",
  "career",
  "speaking",
  "web",
  "study-group",
  "collab",
] as const
export type ServiceIcon = (typeof SERVICE_ICONS)[number]
export type Service = {
  id: string
  title: Localized
  description: Localized
  icon: ServiceIcon
  action: "mailto" | "url"
  url?: string
}

export type TravelLink = { label: Localized; url: string }
export type TravelPlace = { code: string; cities: Localized[]; links?: TravelLink[] }

export type Tag = { id: string; name: Localized }

// specs/003-about/data-model.md：Skill、Resume／WritingItem、Talk
export type Skill = { label: Localized; items: (string | Localized)[] }
export type WritingItem = { year: number; title: Localized; url: string; note?: Localized }
/** resume.yml 其他欄位由 006 定義；003 只用 years 與 writing */
export type Resume = { years: number; writing?: WritingItem[] }
export type Talk = {
  date: string
  event: Localized
  title: Localized
  links?: { label: Localized; url: string }[]
}

const NOW_TYPES: NowType[] = ["reading", "travel", "learning"]
const SERVICE_COUNT = 6
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/

type Obj = Record<string, unknown>
const len = (s: string) => [...s].length

function isLocalized(v: unknown): v is Localized {
  const o = v as Localized
  return !!o && typeof o.zh === "string" && o.zh !== "" && typeof o.en === "string" && o.en !== ""
}

function isDate(v: unknown): boolean {
  if (typeof v !== "string") return false
  const m = DATE.exec(v)
  if (!m) return false
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!))
  return (
    d.getUTCFullYear() === +m[1]! && d.getUTCMonth() === +m[2]! - 1 && d.getUTCDate() === +m[3]!
  )
}

/** 檢查中英文都有填，並且沒有超過字數上限；有問題就把錯誤訊息加進 errors */
function checkLocalized(
  errors: string[],
  at: string,
  v: unknown,
  max?: { zh: number; en: number },
) {
  if (!isLocalized(v)) {
    errors.push(`${at}：需要 zh 與 en`)
    return
  }
  if (max && len(v.zh) > max.zh) errors.push(`${at}.zh：最多 ${max.zh} 字（目前 ${len(v.zh)}）`)
  if (max && len(v.en) > max.en) errors.push(`${at}.en：最多 ${max.en} 字元（目前 ${len(v.en)}）`)
}

function asList(file: string, data: unknown, errors: string[]): Obj[] | null {
  if (!Array.isArray(data)) {
    errors.push(`${file}：必須是清單`)
    return null
  }
  return data as Obj[]
}

function checkUniqueId(errors: string[], at: string, id: unknown, seen: Set<unknown>) {
  if (typeof id !== "string" || !ID.test(id)) errors.push(`${at}：只能是小寫英文、數字與 -`)
  else if (seen.has(id)) errors.push(`${at}：重複（${id}）`)
  seen.add(id)
}

/** 檢查 data/now.yml：每筆要有類別、中英文內容與更新日期 */
export function validateNow(data: unknown): string[] {
  const file = "data/now.yml"
  const errors: string[] = []
  const list = asList(file, data ?? [], errors)
  list?.forEach((item, i) => {
    const at = `${file} [${i}]`
    if (!NOW_TYPES.includes(item?.type as NowType))
      errors.push(`${at}.type：只能是 ${NOW_TYPES.join("、")}`)
    checkLocalized(errors, `${at}.text`, item?.text, { zh: 20, en: 48 })
    if (!isDate(item?.updatedAt)) errors.push(`${at}.updatedAt：必須是合法的 YYYY-MM-DD`)
  })
  return errors
}

/** 檢查 data/services.yml：剛好 6 張卡片，id 不重複，表單卡片要有網址 */
export function validateServices(data: unknown): string[] {
  const file = "data/services.yml"
  const errors: string[] = []
  const list = asList(file, data, errors)
  if (!list) return errors
  const seen = new Set<unknown>()
  list.forEach((s, i) => {
    const at = `${file} [${i}]`
    checkUniqueId(errors, `${at}.id`, s?.id, seen)
    checkLocalized(errors, `${at}.title`, s?.title)
    checkLocalized(errors, `${at}.description`, s?.description)
    if (!SERVICE_ICONS.includes(s?.icon as ServiceIcon))
      errors.push(`${at}.icon：只能是 ${SERVICE_ICONS.join("、")}`)
    if (s?.action === "url") {
      if (s.url === undefined) errors.push(`${at}.url：action 為 url 時必填`)
      else if (typeof s.url !== "string" || !s.url.startsWith("https://"))
        errors.push(`${at}.url：必須以 https:// 開頭`)
    } else if (s?.action === "mailto") {
      if (s.url !== undefined) errors.push(`${at}.url：action 為 mailto 時不可填`)
    } else {
      errors.push(`${at}.action：只能是 mailto 或 url`)
    }
  })
  if (list.length !== SERVICE_COUNT)
    errors.push(`${file}：必須剛好 ${SERVICE_COUNT} 筆（目前 ${list.length} 筆）`)
  return errors
}

/** 檢查 data/travel.yml：國家代碼要是真的（例如 JP、HK）且在洲別對照表裡，每個國家至少一個城市 */
export function validateTravel(data: unknown): string[] {
  const file = "data/travel.yml"
  const errors: string[] = []
  const list = asList(file, data ?? [], errors)
  const seen = new Set<unknown>()
  list?.forEach((p, i) => {
    const at = `${file} [${i}]`
    const code = p?.code
    if (typeof code !== "string" || !/^[A-Z]{2}$/.test(code) || !countries.isValid(code))
      errors.push(`${at}.code：不是 ISO 3166-1 alpha-2 大寫代碼（${String(code)}）`)
    else if (seen.has(code)) errors.push(`${at}.code：重複（${code}）`)
    // 009 FR-3a：旅行足跡頁依洲分組
    else if (!CONTINENT[code])
      errors.push(`${at}.code：${code} 不在洲別對照表，請在 modules/travel-geo.ts 補上`)
    seen.add(code)

    if (!Array.isArray(p?.cities) || p.cities.length === 0)
      errors.push(`${at}.cities：至少要有一個城市`)
    else
      p.cities.forEach((c: unknown, j: number) => checkLocalized(errors, `${at}.cities[${j}]`, c))

    if (p?.links !== undefined) {
      if (!Array.isArray(p.links)) errors.push(`${at}.links：必須是清單`)
      else
        (p.links as Obj[]).forEach((l, j) => {
          checkLocalized(errors, `${at}.links[${j}].label`, l?.label)
          if (typeof l?.url !== "string" || !l.url.startsWith("https://"))
            errors.push(`${at}.links[${j}].url：必須以 https:// 開頭`)
        })
    }
  })
  return errors
}

/** 檢查 data/tags.yml：id 不重複、有中英文名稱。「文章用了不存在的標籤」的檢查在 004 文章功能做 */
export function validateTags(data: unknown): string[] {
  const file = "data/tags.yml"
  const errors: string[] = []
  const list = asList(file, data ?? [], errors)
  const seen = new Set<unknown>()
  list?.forEach((t, i) => {
    const at = `${file} [${i}]`
    checkUniqueId(errors, `${at}.id`, t?.id, seen)
    checkLocalized(errors, `${at}.name`, t?.name)
  })
  return errors
}

function checkHttps(errors: string[], at: string, url: unknown) {
  if (typeof url !== "string" || !url.startsWith("https://"))
    errors.push(`${at}：必須以 https:// 開頭`)
}

/** 檢查 data/skills.yml：3～6 項，每項是粗體類別 + 1～12 個技術名稱（003 FR-11） */
export function validateSkills(data: unknown): string[] {
  const file = "data/skills.yml"
  const errors: string[] = []
  const list = asList(file, data ?? [], errors)
  if (!list) return errors
  list.forEach((s, i) => {
    const at = `${file} [${i}]`
    checkLocalized(errors, `${at}.label`, s?.label, { zh: 20, en: 40 })
    const items = s?.items
    if (!Array.isArray(items) || items.length === 0) {
      errors.push(`${at}.items：至少 1 個`)
      return
    }
    if (items.length > 12) errors.push(`${at}.items：最多 12 個（目前 ${items.length} 個）`)
    items.forEach((item: unknown, j: number) => {
      // 中英相同時寫字串，不同時寫 { zh, en }；每個語系各 ≤ 30 字元
      if (typeof item === "string") {
        if (item === "") errors.push(`${at}.items[${j}]：不可空白`)
        else if (len(item) > 30) errors.push(`${at}.items[${j}]：最多 30 字元（目前 ${len(item)}）`)
      } else if (item && typeof item === "object") {
        checkLocalized(errors, `${at}.items[${j}]`, item, { zh: 30, en: 30 })
      } else errors.push(`${at}.items[${j}]：必須是文字或 zh／en`)
    })
  })
  if (list.length < 3 || list.length > 6)
    errors.push(`${file}：必須有 3～6 筆（目前 ${list.length} 筆）`)
  return errors
}

/** 檢查 data/resume.yml 中 003 用到的 years 與 writing；其他欄位留給 006 檢查，這裡不報錯 */
export function validateResume(data: unknown): string[] {
  const file = "data/resume.yml"
  const errors: string[] = []
  if (!data || typeof data !== "object" || Array.isArray(data)) return [`${file}：必須是物件`]
  const r = data as Obj
  if (!Number.isInteger(r.years) || (r.years as number) < 0)
    errors.push(`${file} years：必須是 0 以上的整數`)
  if (r.writing === undefined) return errors
  if (!Array.isArray(r.writing)) return [...errors, `${file} writing：必須是清單`]
  ;(r.writing as Obj[]).forEach((w, i) => {
    const at = `${file} writing[${i}]`
    if (!Number.isInteger(w?.year) || (w.year as number) < 2000 || (w.year as number) > 2100)
      errors.push(`${at}.year：必須是 2000～2100 的整數`)
    checkLocalized(errors, `${at}.title`, w?.title, { zh: 40, en: 100 })
    checkHttps(errors, `${at}.url`, w?.url)
    if (w?.note !== undefined) checkLocalized(errors, `${at}.note`, w.note, { zh: 40, en: 100 })
  })
  return errors
}

/** 檢查 data/talks.yml：每筆有真實日期、活動、題目，連結選填（003 FR-13） */
export function validateTalks(data: unknown): string[] {
  const file = "data/talks.yml"
  const errors: string[] = []
  const list = asList(file, data ?? [], errors)
  list?.forEach((t, i) => {
    const at = `${file} [${i}]`
    if (!isDate(t?.date)) errors.push(`${at}.date：${String(t?.date)} 不是有效日期`)
    checkLocalized(errors, `${at}.event`, t?.event, { zh: 40, en: 100 })
    checkLocalized(errors, `${at}.title`, t?.title, { zh: 60, en: 150 })
    if (t?.links === undefined) return
    if (!Array.isArray(t.links)) {
      errors.push(`${at}.links：必須是清單`)
      return
    }
    ;(t.links as Obj[]).forEach((l, j) => {
      checkLocalized(errors, `${at}.links[${j}].label`, l?.label, { zh: 10, en: 24 })
      checkHttps(errors, `${at}.links[${j}].url`, l?.url)
    })
  })
  return errors
}

const SOURCES = [
  {
    alias: "now",
    file: "data/now.yml",
    fixture: "tests/fixtures/data/now.yml",
    validate: validateNow,
    type: "NowItem[]",
  },
  { alias: "services", file: "data/services.yml", validate: validateServices, type: "Service[]" },
  {
    alias: "travel",
    file: "data/travel.yml",
    fixture: "tests/fixtures/data/travel.yml",
    validate: validateTravel,
    type: "TravelPlace[]",
  },
  { alias: "tags", file: "data/tags.yml", validate: validateTags, type: "Tag[]" },
  {
    alias: "skills",
    file: "data/skills.yml",
    fixture: "tests/fixtures/data/skills.yml",
    validate: validateSkills,
    type: "Skill[]",
  },
  {
    alias: "resume",
    file: "data/resume.yml",
    fixture: "tests/fixtures/data/resume.yml",
    validate: validateResume,
    type: "Resume",
  },
  {
    alias: "talks",
    file: "data/talks.yml",
    fixture: "tests/fixtures/data/talks.yml",
    validate: validateTalks,
    type: "Talk[]",
  },
] as const

export default defineNuxtModule({
  meta: { name: "site-data" },
  setup(_options, nuxt) {
    const root = nuxt.options.rootDir
    const useFixtures = process.env.E2E_FIXTURES === "1"
    const loaded = SOURCES.map((s) => {
      const rel = useFixtures && "fixture" in s ? s.fixture : s.file
      const path = resolve(root, rel)
      const data = parse(readFileSync(path, "utf8")) ?? []
      return { ...s, path, data, errors: s.validate(data) }
    })

    const errors = loaded.flatMap((s) => s.errors)
    if (errors.length) throw new Error(`data/*.yml 格式錯誤：\n- ${errors.join("\n- ")}`)

    const schema = JSON.stringify(resolve(root, "modules/site-data"))
    for (const s of loaded) {
      const template = addTemplate({
        filename: `site-data/${s.alias}.mjs`,
        getContents: () => `export default ${JSON.stringify(s.data)}\n`,
      })
      nuxt.options.alias[`#${s.alias}`] = template.dst
      nuxt.options.watch.push(s.path)
    }
    addTypeTemplate(
      {
        filename: "types/site-data.d.ts",
        getContents: () =>
          SOURCES.map(
            (s) =>
              `declare module '#${s.alias}' {\n  const data: import(${schema}).${s.type}\n  export default data\n}\n`,
          ).join("\n"),
      },
      { nuxt: true, nitro: true, node: true },
    )
  },
})
