import { describe, expect, it } from "vitest"
import {
  PER_PAGE,
  filterByTag,
  alternateListPath,
  paginate,
  pickRelated,
  ogImageUrl,
  readingMinutes,
  shareLinks,
  tagsWithPosts,
} from "../../app/utils/blog"

// specs/004-blog/data-model.md「純函式」「規格常數」；research R4、R8

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ")

describe("readingMinutes", () => {
  it("004-AC8 中文正文 1,000 字、另有程式碼區塊 → 3 分鐘（程式碼不計）", () => {
    const md = `## 標題\n\n${"字".repeat(1000)}\n\n\`\`\`ts\n${words(2000)}\n\`\`\`\n`
    expect(readingMinutes(md, "zh")).toBe(3)
  })

  it("004-AC8 英文 150 個單字 → 1 分鐘", () => {
    expect(readingMinutes(words(150), "en")).toBe(1)
  })

  it("英文 201 個單字 → 2 分鐘（無條件進位）", () => {
    expect(readingMinutes(words(201), "en")).toBe(2)
  })

  it("~~~ 程式碼區塊、front matter、HTML 註解都不算", () => {
    const md = `---\ntitle: ${"字".repeat(900)}\n---\n<!-- ${"字".repeat(900)} -->\n~~~\n${"字".repeat(900)}\n~~~\n${"字".repeat(400)}`
    expect(readingMinutes(md, "zh")).toBe(1)
  })

  it("連結只算文字、不算網址；圖片不算", () => {
    const url = `https://example.com/${words(300).replaceAll(" ", "/")}`
    const md = `[${words(150)}](${url}) ![${words(300)}](${url}) ${url}`
    expect(readingMinutes(md, "en")).toBe(1)
  })

  it("中文夾英文單字時兩者相加", () => {
    expect(readingMinutes(`${"字".repeat(300)} ${words(101)}`, "zh")).toBe(2)
  })

  it("行內程式碼照算", () => {
    expect(readingMinutes(`\`${words(201)}\``, "en")).toBe(2)
  })

  it("空內文最少 1 分鐘", () => {
    expect(readingMinutes("", "zh")).toBe(1)
    expect(readingMinutes("", "en")).toBe(1)
  })
})

describe("paginate", () => {
  const posts = Array.from({ length: 12 }, (_, i) => i)

  it("每頁 10 篇；12 篇時第 2 頁 2 篇", () => {
    expect(PER_PAGE).toBe(10)
    expect(paginate(posts, 1)).toEqual({ items: posts.slice(0, 10), totalPages: 2 })
    expect(paginate(posts, 2)).toEqual({ items: [10, 11], totalPages: 2 })
  })

  it("超出範圍時是空陣列", () => {
    expect(paginate(posts, 3).items).toEqual([])
    expect(paginate(posts, 0).items).toEqual([])
  })

  it("0 篇時 totalPages 是 1", () => {
    expect(paginate([], 1)).toEqual({ items: [], totalPages: 1 })
  })
})

describe("filterByTag", () => {
  const posts = [
    { path: "/a", tags: ["vue"] },
    { path: "/b", tags: ["nuxt"] },
    { path: "/c", tags: ["vue", "a11y"] },
  ]

  it("回傳全部符合的文章，維持順序", () => {
    expect(filterByTag(posts, "vue").map((p) => p.path)).toEqual(["/a", "/c"])
  })

  it("不存在的標籤回傳空陣列", () => {
    expect(filterByTag(posts, "career")).toEqual([])
    expect(filterByTag(posts, "abc")).toEqual([])
  })
})

describe("pickRelated", () => {
  const post = (path: string, date: string, tags: string[], external?: string) => ({
    path,
    date,
    tags,
    ...(external ? { external } : {}),
  })
  const current = post("/d", "2026-11-01", ["vue", "nuxt"])
  const posts = [
    current,
    post("/c", "2026-10-01", ["vue", "a11y"], "https://example.com"),
    post("/b", "2026-09-01", ["vue", "nuxt"]),
    post("/a", "2026-08-01", ["vue"]),
    post("/g", "2026-04-01", ["vue", "nuxt"]),
    post("/x", "2026-12-01", ["career"]),
  ]

  it("依共同標籤數多到少、日期新到舊；排除自己；含外部文章", () => {
    expect(pickRelated(current, posts).map((p) => p.path)).toEqual(["/b", "/g", "/c"])
  })

  it("共同標籤的文章不足 3 篇時，用最新的文章補滿", () => {
    const only = post("/n", "2026-01-01", ["career"])
    const list = [only, post("/m", "2026-02-01", ["vue"]), post("/l", "2026-03-01", ["vue"]), post("/k", "2026-04-01", ["a11y"])]
    // 沒有共同標籤：全部依日期新到舊
    expect(pickRelated(only, list).map((p) => p.path)).toEqual(["/k", "/l", "/m"])
  })

  it("其他文章不足 3 篇時有幾篇回傳幾篇", () => {
    expect(pickRelated(current, [current, posts[1]!]).map((p) => p.path)).toEqual(["/c"])
    expect(pickRelated(current, [current])).toEqual([])
  })

  it("日期也相同時依 path 排序，結果固定", () => {
    const list = [current, post("/z", "2026-05-01", ["vue"]), post("/y", "2026-05-01", ["vue"])]
    expect(pickRelated(current, list).map((p) => p.path)).toEqual(["/y", "/z"])
  })
})

describe("shareLinks", () => {
  it("LinkedIn、X 的網址與標題有編碼（contracts §5）", () => {
    const url = "https://hannahtw.com/blog/nuxt-i18n"
    const links = shareLinks(url, "Nuxt 多語系 & SEO")
    expect(links.linkedin).toBe(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    )
    expect(links.x).toBe(
      `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent("Nuxt 多語系 & SEO")}`,
    )
  })
})

describe("ogImageUrl（004 FR-9）", () => {
  it("有 cover 時用 cover 的完整網址", () => {
    expect(ogImageUrl("https://hannahtw.com", "/images/blog/a.png")).toBe(
      "https://hannahtw.com/images/blog/a.png",
    )
  })
  it("沒有 cover 時用全站預設圖", () => {
    expect(ogImageUrl("https://hannahtw.com")).toBe("https://hannahtw.com/og-default.png")
    expect(ogImageUrl("https://hannahtw.com", "")).toBe("https://hannahtw.com/og-default.png")
  })
})

describe("tagsWithPosts（005 FR-9、AC9）", () => {
  it("收集所有文章（含外部文章）的標籤", () => {
    const posts = [
      { tags: ["vue", "nuxt"] },
      { tags: ["vue"], external: "https://example.com" },
      { tags: ["a11y"], external: "https://example.com/2" },
    ]
    expect(tagsWithPosts(posts)).toEqual(new Set(["vue", "nuxt", "a11y"]))
  })
  it("沒有文章時是空集合", () => {
    expect(tagsWithPosts([]).size).toBe(0)
  })
})

// 007 research R6：另一語系沒有第 N 頁時，切換與 hreflang 指向列表第一頁
describe("alternateListPath", () => {
  it("另一語系有第 N 頁時指向同一頁", () => {
    expect(alternateListPath(2, 2)).toBe("/blog/page/2")
    expect(alternateListPath(3, 5)).toBe("/blog/page/3")
  })
  it("第 1 頁是 /blog", () => {
    expect(alternateListPath(1, 1)).toBe("/blog")
  })
  it("另一語系頁數不足時指向 /blog", () => {
    expect(alternateListPath(2, 1)).toBe("/blog")
    expect(alternateListPath(4, 3)).toBe("/blog")
  })
})
