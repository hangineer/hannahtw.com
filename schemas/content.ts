// Markdown 內容（關於我、作品）的 front matter 格式。
// content.config.ts 和 modules/content-validate.ts 共用這份：
// - Nuxt Content 用它決定有哪些欄位可以查詢；
// - content-validate 模組用它在建置一開始檢查，有錯就讓建置失敗。
//   （Nuxt Content 自己遇到格式錯誤只會略過那個檔案，不會讓建置失敗。）
// 長度上限依 specs/003-about/data-model.md；中英文的上限不同，所以每種語言各產生一份 schema。
// 只用 zod 內建的檢查（max、regex、length…），Nuxt Content 才能轉換成資料表欄位。
import { z } from "zod"
import { PROJECT_CATEGORIES } from "../shared/project"

export type Lang = "zh" | "en"

export { PROJECT_CATEGORIES, PROJECT_SECTIONS, type ProjectCategory } from "../shared/project"

/** 必填文字；max 有值時限制長度 */
const text = (max?: number) => {
  const s = z
    .string({ required_error: "必填", invalid_type_error: "必須是文字" })
    .trim()
    .min(1, "不可空白")
  return max ? s.max(max, `最多 ${max} 個字`) : s
}

/** 依語言挑長度上限 */
const limit = (lang: Lang, zh: number, en: number) => (lang === "zh" ? zh : en)

export const aboutSchema = (lang: Lang) =>
  z.object({
    title: text(),
    description: text(limit(lang, 80, 160)),
    headline: text(limit(lang, 30, 80)),
  })

const MONTH = String.raw`\d{4}-(0[1-9]|1[0-2])`
/** 2024-03 – 2025-01、2024-03 – 至今（英文版 present）；中間是 en dash，前後各一個空格 */
const periodPattern = (lang: Lang) =>
  new RegExp(`^${MONTH} – (${MONTH}|${lang === "zh" ? "至今" : "present"})$`)

export const projectSchema = (lang: Lang) =>
  z.object({
    title: text(),
    summary: text(limit(lang, 40, 100)),
    cover: z
      .string({ required_error: "必填" })
      .regex(/^\/[^.]+$/, "public/ 底下的路徑，以 / 開頭、不含副檔名"),
    coverAlt: text(),
    category: z
      .array(
        z.enum(PROJECT_CATEGORIES, {
          errorMap: () => ({ message: `只能是 ${PROJECT_CATEGORIES.join("、")}` }),
        }),
        { required_error: "必填" },
      )
      .min(1, "至少要有一個類別"),
    tech: z.array(text(), { required_error: "必填" }),
    period: z
      .string({ required_error: "必填" })
      .regex(
        periodPattern(lang),
        `格式是「YYYY-MM – YYYY-MM」或「YYYY-MM – ${lang === "zh" ? "至今" : "present"}」`,
      ),
    role: text(),
    featured: z.boolean({ invalid_type_error: "必須是 true 或 false" }).default(false),
    order: z.number({ required_error: "必填", invalid_type_error: "必須是數字" }).int("必須是整數"),
    links: z
      .array(
        z.object({
          label: text(),
          url: z
            .string({ required_error: "必填" })
            .url("必須是網址")
            .startsWith("https://", "必須以 https:// 開頭"),
        }),
        { required_error: "必填" },
      )
      .min(1, "至少要有一個連結"),
  })

export const PRIVACY_SECTIONS = {
  zh: ["蒐集哪些資料", "用途", "保存期間與刪除", "分析工具與 Cookie", "聯絡方式"],
  en: [
    "Information Collected",
    "How It's Used",
    "Retention and Deletion",
    "Analytics and Cookies",
    "Contact",
  ],
} as const satisfies Record<Lang, readonly string[]>

export const privacySchema = (_lang: Lang) =>
  z.object({
    title: text(),
    // 寫成 2026-12-28；YAML 會把它讀成日期
    updatedAt: z.date({ required_error: "必填", invalid_type_error: "格式是 YYYY-MM-DD" }),
  })

export type About = z.infer<ReturnType<typeof aboutSchema>>
export type Project = z.infer<ReturnType<typeof projectSchema>>

/** 文章（specs/004-blog/data-model.md「BlogPost」）；中英文規則相同，保留 lang 參數與其他 schema 一致 */
export const blogSchema = (_lang: Lang) =>
  z.object({
    title: text(),
    description: text(),
    // 寫成 2026-12-15；YAML 會把它讀成日期
    date: z.date({ required_error: "必填", invalid_type_error: "格式是 YYYY-MM-DD" }),
    tags: z.array(text(), { required_error: "必填", invalid_type_error: "必須是陣列" }),
    draft: z.boolean({ invalid_type_error: "必須是 true 或 false" }).default(false),
    external: z
      .string({ invalid_type_error: "必須是文字" })
      .url("必須是網址")
      .startsWith("https://", "必須以 https:// 開頭")
      .optional(),
    // 分享圖（004 FR-9）：public/ 裡的 png 或 jpg，例如 /images/blog/hello.png；沒填就用 /og-default.png
    cover: z
      .string({ invalid_type_error: "必須是文字" })
      .regex(/^\/[^\s]+\.(png|jpe?g)$/, "必須是 / 開頭的 .png 或 .jpg 路徑")
      .optional(),
  })

export type BlogPost = z.infer<ReturnType<typeof blogSchema>>
