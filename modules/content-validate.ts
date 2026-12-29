// 建置一開始檢查 Markdown 內容的格式，寫錯就讓建置失敗。
// 為什麼要自己檢查：Nuxt Content 遇到 front matter 格式錯誤時，只會印一行警告、略過那個檔案，
// 建置照樣成功，結果是網站上的內容默默少了一塊（2026-12-15 實測，見 specs/003-about/research.md R5）。
// 錯誤訊息會列出所有問題，每一筆都有檔案路徑和欄位

import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { defineNuxtModule } from "@nuxt/kit"
import { parse } from "yaml"
import type { ZodIssue, ZodTypeAny } from "zod"
import {
  PRIVACY_SECTIONS,
  PROJECT_SECTIONS,
  aboutSchema,
  blogSchema,
  privacySchema,
  projectSchema,
  type Lang,
} from "../schemas/content"

const LANGS: Lang[] = ["zh", "en"]
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*\.md$/
const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/

/** links[1].url 這種寫法 */
const fieldPath = (path: (string | number)[]) =>
  path.map((p, i) => (typeof p === "number" ? `[${p}]` : i ? `.${p}` : p)).join("")

const issueText = (file: string, issue: ZodIssue) =>
  `${file} ${fieldPath(issue.path)}：${issue.message}`

type Parsed = { data: Record<string, unknown>; body: string }

/** 讀檔並拆出 front matter 與內文；失敗時把原因寫進 errors */
function readMarkdown(root: string, file: string, errors: string[]): Parsed | undefined {
  const path = join(root, file)
  if (!existsSync(path)) {
    errors.push(`${file}：檔案不存在`)
    return
  }
  const m = FRONT_MATTER.exec(readFileSync(path, "utf8"))
  if (!m) {
    errors.push(`${file}：開頭要有 --- 包起來的 front matter`)
    return
  }
  try {
    const data = parse(m[1]!) ?? {}
    if (typeof data !== "object" || Array.isArray(data)) throw new Error("必須是物件")
    return { data, body: m[2]! }
  } catch (e) {
    errors.push(`${file}：front matter 不是合法的 YAML（${(e as Error).message}）`)
  }
}

/** 用 schema 解析 data：成功回傳解析後的資料；失敗時把錯誤加進 errors、回傳 undefined */
function parseWithSchema(schema: ZodTypeAny, file: string, data: unknown, errors: string[]) {
  const result = schema.safeParse(data)
  if (!result.success) errors.push(...result.error.issues.map((i) => issueText(file, i)))
  return result.success ? (result.data as Record<string, unknown>) : undefined
}

function checkAbout(root: string, lang: Lang, errors: string[]) {
  const file = `content/${lang}/about.md`
  const md = readMarkdown(root, file, errors)
  if (!md) return
  parseWithSchema(aboutSchema(lang), file, md.data, errors)

  const body = md.body.replace(/<!--[\s\S]*?-->/g, "")
  if (/^#{1,6}\s/m.test(body))
    errors.push(`${file}：內文不可以有標題（H1 是姓名，區塊標題由頁面輸出）`)
  const paragraphs = body.split(/\n\s*\n/).filter((p) => p.trim()).length
  if (paragraphs < 2 || paragraphs > 3)
    errors.push(`${file}：內文要有 2–3 個段落（目前 ${paragraphs} 個）`)
}

function withDate(data: Record<string, unknown>, key: string): Record<string, unknown> {
  const raw = { ...data }
  const v = raw[key]
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const d = new Date(`${v}T00:00:00Z`)
    if (!Number.isNaN(d.getTime())) raw[key] = d
  }
  return raw
}

function checkPrivacy(root: string, lang: Lang, errors: string[]) {
  const file = `content/${lang}/privacy.md`
  const md = readMarkdown(root, file, errors)
  if (!md) return
  parseWithSchema(privacySchema(lang), file, withDate(md.data, "updatedAt"), errors)
  const actual = [...md.body.matchAll(/^##\s+(.+?)\s*#*\s*$/gm)].map((m) => m[1]!)
  for (const t of PRIVACY_SECTIONS[lang])
    if (!actual.includes(t)) errors.push(`${file}：缺少「## ${t}」`)
}

function checkProjects(
  root: string,
  base: string,
  lang: Lang,
  tagIds: Set<string>,
  errors: string[],
) {
  const dir = `${base}/${lang}/projects`
  if (!existsSync(join(root, dir))) return
  for (const name of readdirSync(join(root, dir))
    .filter((n) => n.endsWith(".md"))
    .sort()) {
    const file = `${dir}/${name}`
    if (!SLUG.test(name)) errors.push(`${file}：檔名只能用英文小寫、數字與 -`)
    const md = readMarkdown(root, file, errors)
    if (!md) continue

    const data = parseWithSchema(projectSchema(lang), file, md.data, errors) ?? md.data
    const category = data.category
    if (Array.isArray(category) && new Set(category).size !== category.length)
      errors.push(`${file} category：類別不可重複`)
    const tech = data.tech
    if (Array.isArray(tech))
      tech.forEach((id, i) => {
        if (typeof id === "string" && id && !tagIds.has(id))
          errors.push(`${file} tech[${i}]：${id} 不在 data/tags.yml`)
      })
    const cover = data.cover
    if (typeof cover === "string" && /^\/[^.]+$/.test(cover))
      for (const ext of ["avif", "webp"])
        if (!publicFileExists(root, base, `${cover}.${ext}`))
          errors.push(`${file} cover：找不到 public${cover}.${ext}`)

    checkProjectSections(file, lang, md.body, errors)
  }
}

/**
 * public/ 裡有沒有這個檔案。E2E 建置（base 是 tests/fixtures/content）時也找 tests/fixtures/public/，
 * 那裡的圖片只在 E2E 建置時加進網站（modules/e2e-fixtures.ts；005 research R9）
 */
export function publicFileExists(root: string, base: string, path: string): boolean {
  if (existsSync(join(root, "public", path))) return true
  return base !== "content" && existsSync(join(root, "tests/fixtures/public", path))
}

/** 作品內文：不可以有 H1；H2 必須剛好依序是 4 個固定段落（005 FR-8、research R6） */
function checkProjectSections(file: string, lang: Lang, body: string, errors: string[]) {
  const text = stripNonProse(body)
  if (/^#\s/m.test(text)) errors.push(`${file}：內文不可以有 H1（H1 是作品名稱，內文從 ## 開始）`)
  const expected: readonly string[] = PROJECT_SECTIONS[lang]
  const actual = [...text.matchAll(/^##\s+(.+?)\s*#*\s*$/gm)].map((m) => m[1]!)
  const missing = expected.filter((t) => !actual.includes(t))
  if (missing.length) {
    for (const t of missing) errors.push(`${file}：缺少「## ${t}」`)
  } else if (actual.join("\n") !== expected.join("\n")) {
    errors.push(`${file}：H2 必須依序是「${expected.join("、")}」，目前是「${actual.join("、")}」`)
  }
}

/** 去掉 HTML 註解與程式碼區塊，避免裡面的 # 被當成標題 */
const stripNonProse = (body: string) =>
  body.replace(/<!--[\s\S]*?-->/g, "").replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "")

/** 列出資料夾裡的 .md 檔（依檔名排序）；資料夾不存在時是空陣列 */
const markdownFiles = (root: string, dir: string) =>
  existsSync(join(root, dir))
    ? readdirSync(join(root, dir))
        .filter((n) => n.endsWith(".md"))
        .sort()
    : []

/** 文章（specs/004-blog/data-model.md「BlogPost」、research R9） */
function checkBlog(root: string, base: string, lang: Lang, tagIds: Set<string>, errors: string[]) {
  const dir = `${base}/${lang}/blog`
  for (const name of markdownFiles(root, dir)) {
    const file = `${dir}/${name}`
    if (!SLUG.test(name)) errors.push(`${file}：檔名只能用英文小寫、數字與 -`)
    const md = readMarkdown(root, file, errors)
    if (!md) continue

    const raw = withDate(md.data, "date")
    const data = parseWithSchema(blogSchema(lang), file, raw, errors) ?? raw
    const tags = data.tags
    if (Array.isArray(tags))
      tags.forEach((id, i) => {
        if (typeof id === "string" && id && !tagIds.has(id))
          errors.push(`${file} tags[${i}]：${id} 不在 data/tags.yml`)
      })

    if (typeof data.cover === "string" && /^\/[^\s]+\.(png|jpe?g)$/.test(data.cover)) {
      if (!existsSync(join(root, "public", data.cover)))
        errors.push(`${file} cover：找不到 public${data.cover}`)
    }

    // 外部文章沒有站內頁，內文不使用
    if (data.external) continue
    const body = stripNonProse(md.body)
    if (!body.trim()) errors.push(`${file}：站內文章的內文不可以空白`)
    else if (/^#\s/m.test(body))
      errors.push(`${file}：內文不可以有 H1（H1 是文章標題，內文從 ## 開始）`)
  }
}

function pairFlags(root: string, file: string): { draft: boolean; external: boolean } {
  try {
    const m = FRONT_MATTER.exec(readFileSync(join(root, file), "utf8"))
    const data = (m ? parse(m[1]!) : null) ?? {}
    return { draft: data.draft === true, external: !!data.external }
  } catch {
    return { draft: false, external: false }
  }
}

function checkCounterpart(root: string, from: string, to: string, errors: string[]) {
  const toNames = new Set(markdownFiles(root, to))
  for (const name of markdownFiles(root, from)) {
    const { draft, external } = pairFlags(root, `${from}/${name}`)
    if (draft || external) continue
    if (!toNames.has(name)) errors.push(`${to}/${name}：缺少（${from}/${name} 已存在）`)
    else if (pairFlags(root, `${to}/${name}`).draft)
      errors.push(`${to}/${name}：缺少（${from}/${name} 已發布，這邊是草稿）`)
  }
}

function checkPairs(root: string, base: string, section: "blog" | "projects", errors: string[]) {
  const zh = `${base}/zh/${section}`
  const en = `${base}/en/${section}`

  checkCounterpart(root, zh, en, errors)
  checkCounterpart(root, en, zh, errors)
}

export function validateContent(root: string, { fixtures }: { fixtures: boolean }): string[] {
  const errors: string[] = []
  const tags = parse(readFileSync(join(root, "data/tags.yml"), "utf8")) ?? []
  const tagIds = new Set<string>(
    (Array.isArray(tags) ? tags : []).map((t: { id?: unknown }) => String(t?.id)),
  )
  const base = fixtures ? "tests/fixtures/content" : "content"
  for (const lang of LANGS) {
    checkAbout(root, lang, errors)
    checkPrivacy(root, lang, errors)
    checkProjects(root, base, lang, tagIds, errors)
    checkBlog(root, base, lang, tagIds, errors)
  }
  checkPairs(root, base, "blog", errors)
  checkPairs(root, base, "projects", errors)
  return errors
}

export default defineNuxtModule({
  meta: { name: "content-validate" },
  setup(_options, nuxt) {
    const root = nuxt.options.rootDir
    const errors = validateContent(root, { fixtures: process.env.E2E_FIXTURES === "1" })
    if (errors.length) throw new Error(`content/ 內容格式錯誤：\n- ${errors.join("\n- ")}`)
    nuxt.options.watch.push(resolve(root, "content"))
  },
})
