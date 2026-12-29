// 告訴 Nuxt Content 有哪些內容、front matter 有哪些欄位。
// 中文、英文分成兩組 collection（例如 blog_zh、blog_en），查詢時依目前語系來查。
// 網址不含語系資料夾：content/zh/blog/my-post.md 的網址是 /blog/my-post（英文版自動加 /en）。
// 跑 E2E 測試時（E2E_FIXTURES=1），文章和作品改讀 tests/fixtures/content/ 的測試資料；關於我一律讀正式內容。
import { resolve } from "node:path"
import { defineCollection, defineContentConfig } from "@nuxt/content"
import { defineSitemapSchema } from "@nuxtjs/sitemap/content"
import { z } from "zod"
import { aboutSchema, blogSchema, privacySchema, projectSchema, type Lang } from "./schemas/content"

const fixtures = process.env.E2E_FIXTURES === "1"
const fixtureCwd = fixtures ? { cwd: resolve("tests/fixtures/content") } : {}

const blog = (lang: Lang) =>
  defineCollection({
    type: "page",
    source: { include: `${lang}/blog/*.md`, prefix: "/blog", ...fixtureCwd },
    // 欄位見 specs/004-blog/data-model.md「BlogPost」
    schema: blogSchema(lang).extend({
      // 建置時由 nuxt.config.ts 的 content:file:afterParse 計算（research R4）
      readingTime: z.number().optional(),
      // 外部文章與草稿不進 sitemap（004-AC4、AC5）。傳入自己的 zod：sitemap 套件預設用 zod 4
      sitemap: defineSitemapSchema({
        z,
        name: `blog_${lang}`,
        filter: (entry) => !entry.draft && !entry.external,
      }),
    }),
  })

// 關於我：每個語系只有一個檔案（content/zh/about.md），查詢時直接取第一筆
const about = (lang: Lang) =>
  defineCollection({
    type: "page",
    source: `${lang}/about.md`,
    schema: aboutSchema(lang),
  })

const privacy = (lang: Lang) =>
  defineCollection({
    type: "page",
    source: `${lang}/privacy.md`,
    schema: privacySchema(lang),
  })

// 作品：content/zh/projects/my-project.md → /projects/my-project
const projects = (lang: Lang) =>
  defineCollection({
    type: "page",
    source: { include: `${lang}/projects/*.md`, prefix: "/projects", ...fixtureCwd },
    // ogImage 由 nuxt.config.ts 的 afterParse hook 在建置時填入（005 research R7），不要手寫
    schema: projectSchema(lang).extend({ ogImage: z.string().optional() }),
  })

export default defineContentConfig({
  collections: {
    blog_zh: blog("zh"),
    blog_en: blog("en"),
    about_zh: about("zh"),
    about_en: about("en"),
    projects_zh: projects("zh"),
    projects_en: projects("en"),
    privacy_zh: privacy("zh"),
    privacy_en: privacy("en"),
  },
})
