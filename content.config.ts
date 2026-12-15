// 告訴 Nuxt Content 文章放在哪裡、front matter 有哪些欄位。
// 中文、英文文章分成 blog_zh、blog_en 兩組，查詢時依目前語系來查。
// 網址不含語系資料夾：content/zh/blog/my-post.md 的網址是 /blog/my-post（英文版自動加 /en）。
// 跑 E2E 測試時（E2E_FIXTURES=1）改讀 tests/fixtures/content/ 的測試文章。
// 004 文章功能會再加欄位。
import { resolve } from "node:path"
import { defineCollection, defineContentConfig } from "@nuxt/content"
import { z } from "zod"

const fixtures = process.env.E2E_FIXTURES === "1"
const cwd = fixtures ? resolve("tests/fixtures/content") : undefined

// 每篇文章 front matter 的欄位；格式不對時建置會失敗
const blogSchema = z.object({
  title: z.string(),
  description: z.string(),
  // 寫成 2026-12-15；YAML 會把它讀成日期
  date: z.date(),
  tags: z.array(z.string()),
  draft: z.boolean().default(false),
  external: z.string().url().optional(),
})

const blog = (lang: "zh" | "en") =>
  defineCollection({
    type: "page",
    source: { include: `${lang}/blog/*.md`, prefix: "/blog", ...(cwd ? { cwd } : {}) },
    schema: blogSchema,
  })

export default defineContentConfig({
  collections: {
    blog_zh: blog("zh"),
    blog_en: blog("en"),
  },
})
