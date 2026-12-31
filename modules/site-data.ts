// 建置時讀取並檢查 data/ 底下的近況、服務卡片、旅行足跡、標籤、興趣卡片五個檔案。
// 資料寫錯（例如少填英文、日期格式不對）就讓建置失敗，並指出是哪個檔案的第幾筆、哪個欄位，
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
export type Proof = { text: Localized; url?: string }
export type Service = {
  id: string
  title: Localized
  description: Localized
  /** 服務視窗的「服務內容」，2～5 點（specs/002-home/data-model.md Service.details） */
  details: Localized[]
  /** 服務視窗的「經驗與實績」，0～5 點（Service.proofs） */
  proofs?: Proof[]
  icon: ServiceIcon
  action: "mailto" | "url"
  url?: string
}

export type TravelLink = { label: Localized; url: string }
export type TravelPlace = { code: string; cities: Localized[]; links?: TravelLink[] }

export type Tag = { id: string; name: Localized }

// specs/003-about/data-model.md：Skill、Resume／WritingItem、Talk
export type Skill = { label: Localized; items: (string | Localized)[] }
export type WritingItem = { title: Localized; url: string; note?: Localized }

export type WorkItem = {
  company: Localized
  url?: string
  role: Localized
  start: string
  end?: string
  highlights: Localized[]
}
export type CertificationItem = { name: Localized; issuer: Localized; date: string; url?: string }
export type VolunteerItem = {
  name: Localized
  role: Localized
  years: number[]
  highlights?: Localized[]
}

export type Resume = {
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

/** YYYY-MM，月份 01～12（003 工作經歷的起訖年月、證照的取得年月） */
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
  list.forEach((s, i) => checkService(errors, `${file} [${i}]`, s, seen))
  if (list.length < 1 || list.length > SERVICE_MAX)
    errors.push(`${file}：必須有 1～${SERVICE_MAX} 筆（目前 ${list.length} 筆）`)
  return errors
}

function checkService(errors: string[], at: string, s: Obj | undefined, seen: Set<unknown>) {
  checkUniqueId(errors, `${at}.id`, s?.id, seen)
  checkLocalized(errors, `${at}.title`, s?.title)
  checkLocalized(errors, `${at}.description`, s?.description)
  checkServiceDetails(errors, at, s?.details)
  checkServiceProofs(errors, at, s?.proofs)
  if (!SERVICE_ICONS.includes(s?.icon as ServiceIcon))
    errors.push(`${at}.icon：只能是 ${SERVICE_ICONS.join("、")}`)
  checkServiceAction(errors, at, s?.action, s?.url)
}

/** details：2～5 點，每點中英文都要有 */
function checkServiceDetails(errors: string[], at: string, value: unknown) {
  const details = Array.isArray(value) ? value : []
  if (details.length < 2 || details.length > 5)
    errors.push(`${at}.details：需要 2～5 點（目前 ${details.length} 點）`)
  details.forEach((x: unknown, j: number) =>
    checkLocalized(errors, `${at}.details[${j}]`, x, { zh: 60, en: 150 }),
  )
}

/** proofs：選填；有填就是最多 5 點的清單，網址選填但要 https */
function checkServiceProofs(errors: string[], at: string, value: unknown) {
  if (value === undefined) return
  if (!Array.isArray(value)) {
    errors.push(`${at}.proofs：必須是清單`)
    return
  }
  if (value.length > 5) errors.push(`${at}.proofs：最多 5 點（目前 ${value.length} 點）`)
  ;(value as Obj[]).forEach((p, j) => {
    checkLocalized(errors, `${at}.proofs[${j}].text`, p?.text, { zh: 60, en: 150 })
    if (p?.url !== undefined) checkHttps(errors, `${at}.proofs[${j}].url`, p.url)
  })
}

/** action：mailto 不可填 url；url 一定要有 https 網址 */
function checkServiceAction(errors: string[], at: string, action: unknown, url: unknown) {
  if (action === "mailto") {
    if (url !== undefined) errors.push(`${at}.url：action 為 mailto 時不可填`)
    return
  }
  if (action !== "url") {
    errors.push(`${at}.action：只能是 mailto 或 url`)
    return
  }
  if (url === undefined) errors.push(`${at}.url：action 為 url 時必填`)
  else checkHttps(errors, `${at}.url`, url)
}

/** 檢查 data/travel.yml：國家代碼要是真的（例如 JP、HK）且在洲別對照表裡，每個國家至少一個城市 */
export function validateTravel(data: unknown): string[] {
  const file = "data/travel.yml"
  const errors: string[] = []
  const list = asList(file, data ?? [], errors)
  const seen = new Set<unknown>()
  list?.forEach((p, i) => {
    const at = `${file} [${i}]`
    checkTravelCode(errors, `${at}.code`, p?.code, seen)
    checkTravelCities(errors, `${at}.cities`, p?.cities)
    checkTravelLinks(errors, `${at}.links`, p?.links)
  })
  return errors
}

/** 國家代碼：ISO 3166-1 alpha-2 大寫、不重複、在洲別對照表裡（009 FR-3a：旅行足跡頁依洲分組） */
function checkTravelCode(errors: string[], at: string, code: unknown, seen: Set<unknown>) {
  if (typeof code !== "string" || !/^[A-Z]{2}$/.test(code) || !countries.isValid(code))
    errors.push(`${at}：不是 ISO 3166-1 alpha-2 大寫代碼（${String(code)}）`)
  else if (seen.has(code)) errors.push(`${at}：重複（${code}）`)
  else if (!CONTINENT[code])
    errors.push(`${at}：${code} 不在洲別對照表，請在 modules/travel-geo.ts 補上`)
  seen.add(code)
}

/** 城市：至少一個，每個都要有中英文 */
function checkTravelCities(errors: string[], at: string, cities: unknown) {
  if (!Array.isArray(cities) || cities.length === 0) {
    errors.push(`${at}：至少要有一個城市`)
    return
  }
  cities.forEach((c: unknown, j: number) => checkLocalized(errors, `${at}[${j}]`, c))
}

/** 連結：選填；有填就是清單，每筆要有中英文標籤與 https 網址 */
function checkTravelLinks(errors: string[], at: string, links: unknown) {
  if (links === undefined) return
  if (!Array.isArray(links)) {
    errors.push(`${at}：必須是清單`)
    return
  }
  ;(links as Obj[]).forEach((l, j) => {
    checkLocalized(errors, `${at}[${j}].label`, l?.label)
    checkHttps(errors, `${at}[${j}].url`, l?.url)
  })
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

/** 檢查 data/skills.yml：至少 1 項，每項是粗體類別 + 1～12 個技術名稱（003 FR-3） */
export function validateSkills(data: unknown): string[] {
  const file = "data/skills.yml"
  const errors: string[] = []
  const list = asList(file, data ?? [], errors)
  if (!list) return errors
  list.forEach((s, i) => checkSkillGroup(errors, `${file} [${i}]`, s))
  if (list.length === 0) errors.push(`${file}：至少要有 1 筆`)
  return errors
}

/** 一個技能類別：中英文標籤 + 1～12 個技術名稱 */
function checkSkillGroup(errors: string[], at: string, s: Obj | undefined) {
  checkLocalized(errors, `${at}.label`, s?.label, { zh: 20, en: 40 })
  const items = s?.items
  if (!Array.isArray(items) || items.length === 0) {
    errors.push(`${at}.items：至少 1 個`)
    return
  }
  if (items.length > 12) errors.push(`${at}.items：最多 12 個（目前 ${items.length} 個）`)
  items.forEach((item: unknown, j: number) => checkSkillItem(errors, `${at}.items[${j}]`, item))
}

/** 一個技術名稱：中英相同時寫字串，不同時寫 { zh, en }；每個語系各 ≤ 40 字元 */
function checkSkillItem(errors: string[], at: string, item: unknown) {
  if (item && typeof item === "object") {
    checkLocalized(errors, at, item, { zh: 40, en: 40 })
    return
  }
  if (typeof item !== "string") errors.push(`${at}：必須是文字或 zh／en`)
  else if (item === "") errors.push(`${at}：不可空白`)
  else if (len(item) > 40) errors.push(`${at}：最多 40 字元（目前 ${len(item)}）`)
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

/** 工作經歷一筆：公司（url 選填）、職稱、起訖年月（end 選填、不可早於 start）、2～5 點成果 */
function checkWork(errors: string[], at: string, w: Obj) {
  checkLocalized(errors, `${at}.company`, w?.company, { zh: 30, en: 60 })
  checkLocalized(errors, `${at}.role`, w?.role, { zh: 30, en: 60 })
  if (w?.url !== undefined) checkHttps(errors, `${at}.url`, w.url)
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
  if (w?.year !== undefined) errors.push(`${at}.year：已移除，請刪除（依檔案順序顯示）`)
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
  checkLocalized(errors, `${at}.name`, v?.name, { zh: 40, en: 40 })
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
  if (v?.note !== undefined) errors.push(`${at}.note：已改用 highlights（清單，每點一行）`)
  const highlights = v?.highlights
  if (highlights === undefined) return
  if (!Array.isArray(highlights) || highlights.length < 1 || highlights.length > 5) {
    errors.push(`${at}.highlights：需要 1～5 點`)
    return
  }
  highlights.forEach((x: unknown, j: number) =>
    checkLocalized(errors, `${at}.highlights[${j}]`, x, { zh: 80, en: 200 }),
  )
}

export function validateResume(data: unknown): string[] {
  const file = "data/resume.yml"
  if (!data || typeof data !== "object" || Array.isArray(data)) return [`${file}：必須是物件`]
  const r = data as Obj
  const errors: string[] = []

  // 006 的總年資、期望職位已移除（specs/003-about research R18）
  for (const key of ["years", "title"])
    if (key in r) errors.push(`${file} ${key}：已移除，請刪除這個欄位`)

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
