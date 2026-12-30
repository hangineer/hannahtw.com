// 建置時讀取並檢查 data/ 底下的近況、服務卡片、旅行足跡、標籤、興趣卡片五個檔案。
// 資料寫錯（例如少填英文、日期格式不對）就讓建置失敗，並指出是哪個檔案的第幾筆、哪個欄位，
// 免得錯誤的內容被部署上線。檢查通過後，元件用 import now from "#now" 這種方式取得資料。
// 跑 E2E 測試時（E2E_FIXTURES=1），有 fixture 的來源改讀 tests/fixtures/data/ 底下的測試資料。
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { addTemplate, addTypeTemplate, defineNuxtModule } from "@nuxt/kit"
import countries from "i18n-iso-countries"
import { parse } from "yaml"
import { missingLangErrors, type Localized } from "./profile-schema"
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

export type WorkItem = {
  company: Localized
  role: Localized
  start: string
  end?: string
  highlights: Localized[]
}
export type CertificationItem = { name: Localized; issuer: Localized; date: string; url?: string }
export type VolunteerItem = { name: Localized; role: Localized; years: number[]; note?: Localized }

export type Resume = {
  years: number
  title: Localized
  work: WorkItem[]
  writing?: WritingItem[]
  certifications?: CertificationItem[]
  volunteer?: VolunteerItem[]
}
export type Talk = {
  date: string
  event: Localized
  title: Localized
  links?: { label: Localized; url: string }[]
}

const NOW_TYPES: NowType[] = ["reading", "travel", "learning"]
const SERVICE_MAX = 9
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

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

/** YYYY-MM，月份 01～12（006 的起訖年月、取得年月） */
function isYearMonth(v: unknown): v is string {
  return typeof v === "string" && YEAR_MONTH.test(v)
}

/** 檢查中英文都有填，並且沒有超過字數上限；有問題就把錯誤訊息加進 errors */
function checkLocalized(
  errors: string[],
  at: string,
  v: unknown,
  max?: { zh: number; en: number },
) {
  if (!isLocalized(v)) {
    errors.push(...missingLangErrors(at, v))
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

/** 檢查 data/services.yml：1～9 張卡片，id 不重複，表單卡片要有網址 */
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
  if (list.length < 1 || list.length > SERVICE_MAX)
    errors.push(`${file}：必須有 1～${SERVICE_MAX} 筆（目前 ${list.length} 筆）`)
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

/** 檢查年月欄位，不合法時加一則錯誤 */
function checkYearMonth(errors: string[], at: string, v: unknown) {
  if (!isYearMonth(v)) errors.push(`${at}：${String(v)} 不是有效的 YYYY-MM`)
}

function optionalList(errors: string[], at: string, v: unknown): Obj[] | null {
  if (v === undefined) return []
  if (!Array.isArray(v)) {
    errors.push(`${at}：必須是清單`)
    return null
  }
  return v as Obj[]
}

const isYear = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) >= 2000 && (v as number) <= 2100

function checkOptionalLocalized(
  errors: string[],
  at: string,
  v: unknown,
  max: { zh: number; en: number },
) {
  if (v !== undefined) checkLocalized(errors, at, v, max)
}

/** 工作經歷一筆：公司、職稱、起訖年月（end 選填、不可早於 start）、2～5 點成果 */
function checkWork(errors: string[], at: string, w: Obj) {
  checkLocalized(errors, `${at}.company`, w?.company, { zh: 30, en: 60 })
  checkLocalized(errors, `${at}.role`, w?.role, { zh: 30, en: 60 })
  checkYearMonth(errors, `${at}.start`, w?.start)
  if (w?.end !== undefined) {
    checkYearMonth(errors, `${at}.end`, w.end)
    if (isYearMonth(w.start) && isYearMonth(w.end) && w.end < w.start)
      errors.push(`${at}.end：不可早於 start`)
  }
  const highlights = Array.isArray(w?.highlights) ? w.highlights : []
  if (highlights.length < 2 || highlights.length > 5)
    errors.push(`${at}.highlights：需要 2～5 點（目前 ${highlights.length} 點）`)
  highlights.forEach((x: unknown, j: number) =>
    checkLocalized(errors, `${at}.highlights[${j}]`, x, { zh: 80, en: 200 }),
  )
}

function checkWriting(errors: string[], at: string, w: Obj) {
  if (!isYear(w?.year)) errors.push(`${at}.year：必須是 2000～2100 的整數`)
  checkLocalized(errors, `${at}.title`, w?.title, { zh: 40, en: 100 })
  checkHttps(errors, `${at}.url`, w?.url)
  checkOptionalLocalized(errors, `${at}.note`, w?.note, { zh: 40, en: 100 })
}

function checkCertification(errors: string[], at: string, c: Obj) {
  checkLocalized(errors, `${at}.name`, c?.name, { zh: 40, en: 100 })
  checkLocalized(errors, `${at}.issuer`, c?.issuer, { zh: 30, en: 80 })
  checkYearMonth(errors, `${at}.date`, c?.date)
  if (c?.url !== undefined) checkHttps(errors, `${at}.url`, c.url)
}

function checkVolunteer(errors: string[], at: string, v: Obj) {
  checkLocalized(errors, `${at}.name`, v?.name, { zh: 30, en: 80 })
  checkLocalized(errors, `${at}.role`, v?.role, { zh: 30, en: 80 })
  const years = v?.years
  if (!Array.isArray(years) || years.length === 0) errors.push(`${at}.years：至少 1 個`)
  else {
    const seen = new Set<number>()
    years.forEach((y: unknown, j: number) => {
      if (!isYear(y)) errors.push(`${at}.years[${j}]：必須是 2000～2100 的整數`)
      else if (seen.has(y)) errors.push(`${at}.years：年份重複（${y}）`)
      else seen.add(y)
    })
  }
  checkOptionalLocalized(errors, `${at}.note`, v?.note, { zh: 80, en: 200 })
}

export function validateResume(data: unknown): string[] {
  const file = "data/resume.yml"
  if (!data || typeof data !== "object" || Array.isArray(data)) return [`${file}：必須是物件`]
  const r = data as Obj
  const errors: string[] = []

  if (!Number.isInteger(r.years) || (r.years as number) < 0)
    errors.push(`${file} years：必須是 0 以上的整數`)
  checkLocalized(errors, `${file} title`, r.title, { zh: 30, en: 60 })

  if (!Array.isArray(r.work) || r.work.length === 0) errors.push(`${file} work：至少 1 筆`)
  else (r.work as Obj[]).forEach((w, i) => checkWork(errors, `${file} work[${i}]`, w))

  const lists = [
    ["writing", checkWriting],
    ["certifications", checkCertification],
    ["volunteer", checkVolunteer],
  ] as const

  for (const [key, check] of lists)
    optionalList(errors, `${file} ${key}`, r[key])?.forEach((item, i) =>
      check(errors, `${file} ${key}[${i}]`, item),
    )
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

    const typesModulePath = JSON.stringify(resolve(root, "modules/site-data"))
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
              `declare module '#${s.alias}' {\n  const data: import(${typesModulePath}).${s.type}\n  export default data\n}\n`,
          ).join("\n"),
      },
      { nuxt: true, nitro: true, node: true },
    )
  },
})
