// 告訴 Nuxt Content 有哪些內容、front matter 有哪些欄位。
// 中文、英文分成兩組 collection（例如 blog_zh、blog_en），查詢時依目前語系來查。
// 網址不含語系資料夾：content/zh/blog/my-post.md 的網址是 /blog/my-post（英文版自動加 /en）。
// 跑 E2E 測試時（E2E_FIXTURES=1），文章和作品改讀 tests/fixtures/content/ 的測試資料；關於我一律讀正式內容。
import { resolve } from "node:path"
import { defineCollection, defineContentConfig } from "@nuxt/content"
import { z } from "zod"
import { aboutSchema, projectSchema, type Lang } from "./schemas/content"

const fixtures = process.env.E2E_FIXTURES === "1"
const fixtureCwd = fixtures ? { cwd: resolve("tests/fixtures/content") } : {}

// 每篇文章 front matter 的欄位（004 會擴充，並加入 content-validate 的檢查）
const blogSchema = z.object({
  title: z.string(),
  description: z.string(),
  // 寫成 2026-12-15；YAML 會把它讀成日期
  date: z.date(),
  tags: z.array(z.string()),
  draft: z.boolean().default(false),
  external: z.string().url().optional(),
})

const blog = (lang: Lang) =>
  defineCollection({
    type: "page",
    source: { include: `${lang}/blog/*.md`, prefix: "/blog", ...fixtureCwd },
    schema: blogSchema,
  })

// 關於我：每個語系只有一個檔案（content/zh/about.md），查詢時直接取第一筆
const about = (lang: Lang) =>
  defineCollection({
    type: "page",
    source: `${lang}/about.md`,
    schema: aboutSchema(lang),
  })

// 作品：content/zh/projects/my-project.md → /projects/my-project
const projects = (lang: Lang) =>
  defineCollection({
    type: "page",
    source: { include: `${lang}/projects/*.md`, prefix: "/projects", ...fixtureCwd },
    schema: projectSchema(lang),
  })

export default defineContentConfig({
  collections: {
    blog_zh: blog("zh"),
    blog_en: blog("en"),
    about_zh: about("zh"),
    about_en: about("en"),
    projects_zh: projects("zh"),
    projects_en: projects("en"),
  },
})
