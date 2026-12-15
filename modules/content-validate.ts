// 建置一開始檢查 Markdown 內容（關於我、作品）的格式，寫錯就讓建置失敗。
// 為什麼要自己檢查：Nuxt Content 遇到 front matter 格式錯誤時，只會印一行警告、略過那個檔案，
// 建置照樣成功，結果是網站上的內容默默少了一塊（2026-12-15 實測，見 specs/003-about/research.md R5）。
// 錯誤訊息會列出所有問題，每一筆都有檔案路徑和欄位，例如：
//   content/zh/projects/demo.md tech[1]：vuejs 不在 data/tags.yml
// 跑 E2E 測試時（E2E_FIXTURES=1），作品改讀 tests/fixtures/content/ 的測試資料。
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { defineNuxtModule } from "@nuxt/kit"
import { parse } from "yaml"
import type { ZodIssue, ZodTypeAny } from "zod"
import { aboutSchema, projectSchema, type Lang } from "../schemas/content"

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

function check(schema: ZodTypeAny, file: string, data: unknown, errors: string[]) {
  const result = schema.safeParse(data)
  if (!result.success) errors.push(...result.error.issues.map((i) => issueText(file, i)))
  return result.success ? (result.data as Record<string, unknown>) : undefined
}

function checkAbout(root: string, lang: Lang, errors: string[]) {
  const file = `content/${lang}/about.md`
  const md = readMarkdown(root, file, errors)
  if (!md) return
  check(aboutSchema(lang), file, md.data, errors)

  const body = md.body.replace(/<!--[\s\S]*?-->/g, "")
  if (/^#{1,6}\s/m.test(body))
    errors.push(`${file}：內文不可以有標題（H1 是姓名，區塊標題由頁面輸出）`)
  const paragraphs = body.split(/\n\s*\n/).filter((p) => p.trim()).length
  if (paragraphs < 2 || paragraphs > 3)
    errors.push(`${file}：內文要有 2–3 個段落（目前 ${paragraphs} 個）`)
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

    const data = check(projectSchema(lang), file, md.data, errors) ?? md.data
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
        if (!existsSync(join(root, "public", `${cover}.${ext}`)))
          errors.push(`${file} cover：找不到 public${cover}.${ext}`)
  }
}

/** 檢查關於我與作品的內容，回傳錯誤清單（空的代表全部合法） */
export function validateContent(root: string, { fixtures }: { fixtures: boolean }): string[] {
  const errors: string[] = []
  const tags = parse(readFileSync(join(root, "data/tags.yml"), "utf8")) ?? []
  const tagIds = new Set<string>(
    (Array.isArray(tags) ? tags : []).map((t: { id?: unknown }) => String(t?.id)),
  )
  const projectsBase = fixtures ? "tests/fixtures/content" : "content"
  for (const lang of LANGS) {
    checkAbout(root, lang, errors)
    checkProjects(root, projectsBase, lang, tagIds, errors)
  }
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
