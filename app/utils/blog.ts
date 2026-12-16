// 文章列表、文章頁共用的純函式（specs/004-blog/data-model.md「純函式」「規格常數」）。
// 元件只負責顯示；分頁、篩選、相關文章、閱讀時間的規則都在這裡，方便寫單元測試。

/** 每頁篇數（004 FR-1） */
export const PER_PAGE = 10
/** 相關文章篇數（004 FR-8） */
export const RELATED_COUNT = 3

const WORDS_PER_MINUTE = { zh: 400, en: 200 } as const

const HAN = /\p{Script=Han}/gu
const WORD = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g

/** 去掉不算字數的部分：front matter、HTML 註解、程式碼區塊、圖片、網址、HTML 標籤 */
function readableText(markdown: string): string {
  return (
    markdown
      .replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      // 圍起來的程式碼區塊：``` 或 ~~~，到同樣符號的結尾為止
      .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/<https?:\/\/[^>]*>/g, "")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/<[^>]+>/g, "")
  )
}

/**
 * 閱讀分鐘數（004 FR-5、research R4）：
 * 中文 = 漢字數 + 英數單字數，每分鐘 400；英文 = 單字數，每分鐘 200。
 * 程式碼區塊不算，行內程式碼照算；無條件進位，最少 1 分鐘。
 */
export function readingMinutes(markdown: string, lang: "zh" | "en"): number {
  const text = readableText(markdown)
  const words = text.match(WORD)?.length ?? 0
  const count = lang === "zh" ? (text.match(HAN)?.length ?? 0) + words : words
  return Math.max(1, Math.ceil(count / WORDS_PER_MINUTE[lang]))
}

/** 第 page 頁的文章與總頁數；page 超出範圍時 items 為空。0 篇時 totalPages 為 1 */
export function paginate<T>(posts: readonly T[], page: number): { items: T[]; totalPages: number } {
  const totalPages = Math.max(1, Math.ceil(posts.length / PER_PAGE))
  if (!Number.isInteger(page) || page < 1) return { items: [], totalPages }
  return { items: posts.slice((page - 1) * PER_PAGE, page * PER_PAGE), totalPages }
}

/** 含該標籤的全部文章，維持原本順序 */
export function filterByTag<T extends { tags: readonly string[] }>(
  posts: readonly T[],
  tag: string,
): T[] {
  return posts.filter((p) => p.tags.includes(tag))
}

type Relatable = { path: string; date: string; tags: readonly string[] }

/**
 * 相關文章（004 FR-8、research R8）：排除自己，依共同標籤數多到少、日期新到舊、path 排序，取前 3 篇。
 * 沒有共同標籤的文章排在後面並依日期排序，所以不足 3 篇時自然用最新文章補滿。
 */
export function pickRelated<T extends Relatable>(
  current: Relatable,
  posts: readonly T[],
  count = RELATED_COUNT,
): T[] {
  const shared = (p: T) => p.tags.filter((t) => current.tags.includes(t)).length
  return posts
    .filter((p) => p.path !== current.path)
    .map((p) => ({ p, score: shared(p) }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.p.date.localeCompare(a.p.date) ||
        a.p.path.localeCompare(b.p.path),
    )
    .slice(0, count)
    .map(({ p }) => p)
}

/** LinkedIn、X 的分享網址（004 FR-13、contracts §5） */
export function shareLinks(url: string, title: string) {
  const u = encodeURIComponent(url)
  return {
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
    x: `https://x.com/intent/post?url=${u}&text=${encodeURIComponent(title)}`,
  }
}

/**
 * 直接開 /blog?tag=… 時，預先產生的 HTML 是未篩選的第 1 頁。這段 script 在畫面出現前執行，
 * 讓 base.css 先隱藏列表與分頁；BlogIndex 篩選完成後移除屬性（research R3）。不經過打包，寫成字串。
 */
export const BLOG_FILTER_SCRIPT = `(function(){try{if(/^\\/(en\\/)?blog\\/?$/.test(location.pathname)&&new URLSearchParams(location.search).get('tag')){document.documentElement.setAttribute('data-blog-filter','')}}catch(e){}})()`

/** 全站預設分享圖（public/og-default.png，1200×630；004 FR-9、research R7） */
export const DEFAULT_OG_IMAGE = "/og-default.png"

/** 分享圖的完整網址：文章有 cover 就用 cover，否則用全站預設圖 */
export function ogImageUrl(siteUrl: string, cover?: string): string {
  return new URL(cover || DEFAULT_OG_IMAGE, siteUrl).href
}
