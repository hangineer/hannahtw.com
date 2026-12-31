import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { expect, test, type Page } from "@playwright/test"
import { validateContent } from "../../modules/content-validate"
import { fixturePosts, gotoHydrated, readYaml } from "./helpers"

// specs/004-blog/spec.md 驗收標準；測試名稱以驗收編號開頭（憲章 V）
// 測試用的建置會設定 E2E_FIXTURES=1：文章改用 tests/fixtures/content/（中文 12 篇已發布、全部有 vue、
// post-c 是外部文章、post-draft 是草稿；英文 11 篇，與中文成對，只少 post-c 與 post-draft，見 007 FR-5）。見 specs/004-blog/contracts/ui-contract.md §8。

const posts = fixturePosts("zh")
const tags = readYaml<{ id: string; name: { zh: string } }[]>("data/tags.yml")
const OUT = ".output/public"
const titleOf = (slug: string) =>
  readFileSync(`tests/fixtures/content/zh/blog/${slug}.md`, "utf8").match(/^title: (.+)$/m)![1]!

/** sitemap index 底下所有子 sitemap 的網址 */
async function sitemapUrls(page: Page): Promise<string> {
  const index = await (await page.request.get("/sitemap_index.xml")).text()
  const children = [...index.matchAll(/<loc>https:\/\/hannahtw\.com([^<]+)<\/loc>/g)].map(
    (m) => m[1]!,
  )
  expect(children.length).toBeGreaterThan(0)
  const bodies = await Promise.all(children.map(async (c) => (await page.request.get(c)).text()))
  return bodies.join("\n")
}

test.describe("004 文章列表", () => {
  test("004-AC1 12 篇時第 1 頁 10 篇與分頁，第 2 頁 2 篇且是獨立 HTML", async ({ page }) => {
    expect(posts).toHaveLength(12)
    await page.goto("/blog")
    const items = page.getByTestId("post-item")
    await expect(items).toHaveCount(10)
    await expect(items.getByRole("heading", { level: 3 })).toHaveText(
      posts.slice(0, 10).map((p) => new RegExp(p.title)),
    )
    const pager = page.getByTestId("pagination")
    await expect(pager.getByRole("link", { name: "下一頁" })).toHaveAttribute(
      "href",
      "/blog/page/2",
    )
    await expect(pager.getByRole("link", { name: "上一頁" })).toHaveCount(0)

    await page.goto("/blog/page/2")
    await expect(page.getByTestId("post-item")).toHaveCount(2)
    await expect(
      page.getByTestId("pagination").getByRole("link", { name: "上一頁" }),
    ).toHaveAttribute("href", "/blog")

    expect(existsSync(`${OUT}/blog/page/2/index.html`)).toBe(true)
    expect(existsSync(`${OUT}/blog/page/1`)).toBe(false)
    const html = await (await page.request.get("/blog/page/2")).text()
    for (const p of posts.slice(10)) expect(html).toContain(p.title)
  })

  test("004-AC10 切換成列表後換頁仍是列表，重新整理回到卡片", async ({ page }) => {
    await gotoHydrated(page, "/blog")
    const toggle = page.getByTestId("view-toggle")
    const card = toggle.getByRole("button", { name: "卡片" })
    const list = toggle.getByRole("button", { name: "列表" })
    await expect(card).toHaveAttribute("aria-pressed", "true")
    await expect(page.getByTestId("post-item").first().locator("img")).toHaveCount(1)

    await list.click()
    await expect(list).toHaveAttribute("aria-pressed", "true")
    await expect(card).toHaveAttribute("aria-pressed", "false")
    await expect(page.getByTestId("post-item")).toHaveCount(10)
    await expect(page.getByTestId("post-item").first().locator("img")).toHaveCount(0)

    await page.getByTestId("pagination").getByRole("link", { name: "下一頁" }).click()
    await expect(page).toHaveURL(/\/blog\/page\/2$/)
    await expect(
      page.getByTestId("view-toggle").getByRole("button", { name: "列表" }),
    ).toHaveAttribute("aria-pressed", "true")
    await expect(page.getByTestId("post-item")).toHaveCount(2)
    await expect(page.getByTestId("post-item").first().locator("img")).toHaveCount(0)

    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true")
    await expect(
      page.getByTestId("view-toggle").getByRole("button", { name: "卡片" }),
    ).toHaveAttribute("aria-pressed", "true")
  })

  test("004-AC2 點標籤「Vue」後 12 篇同一頁、沒有分頁，重新整理後仍是篩選狀態", async ({
    page,
  }) => {
    await gotoHydrated(page, "/blog")
    const bar = page.getByTestId("tag-bar")
    await bar.getByRole("link", { name: "Vue" }).click()
    await expect(page).toHaveURL(/\/blog\?tag=vue$/)
    await expect(page.getByTestId("post-item")).toHaveCount(12)
    await expect(page.getByTestId("pagination")).toHaveCount(0)
    await expect(bar.getByRole("link", { name: "Vue" })).toHaveAttribute("aria-current", "true")

    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true")
    await expect(page.getByTestId("post-item")).toHaveCount(12)
    await expect(page.getByTestId("pagination")).toHaveCount(0)
    await expect(page.getByTestId("post-list")).toBeVisible()
  })

  test("004-FR3 標籤列列出全部標籤；沒有文章或不存在的標籤顯示「沒有符合的文章」", async ({
    page,
  }) => {
    await gotoHydrated(page, "/blog")
    await expect(page.getByTestId("tag-bar").getByRole("link")).toHaveText([
      "全部",
      ...tags.map((t) => t.name.zh),
    ])
    await expect(page.getByTestId("tag-bar").getByRole("link", { name: "全部" })).toHaveAttribute(
      "aria-current",
      "true",
    )

    for (const tag of ["career", "abc"]) {
      await gotoHydrated(page, `/blog?tag=${tag}`)
      await expect(page.getByTestId("post-empty")).toHaveText("沒有符合的文章")
      await expect(page.getByTestId("post-item")).toHaveCount(0)
      await expect(page.getByTestId("pagination")).toHaveCount(0)
    }
  })

  test("004-FR2 每篇顯示標題、日期、摘要、標籤", async ({ page }) => {
    await page.goto("/blog")
    const first = page.getByTestId("post-item").first()
    await expect(first).toContainText(posts[0]!.title)
    await expect(first.locator("time")).toHaveAttribute("datetime", posts[0]!.date)
    await expect(first).toContainText("最新的已發布文章")
    await expect(first).toContainText("Vue")
  })

  test("004-AC4 外部文章在列表與首頁標示「外部」，在新分頁開啟原文", async ({ page }) => {
    const external = posts.find((p) => p.external)!
    for (const url of ["/blog", "/"]) {
      await page.goto(url)
      const item = page.getByTestId("post-item").filter({ hasText: external.title })
      await expect(item).toContainText("外部")
      const link = item.getByRole("link")
      await expect(link).toHaveAttribute("href", external.external!)
      await expect(link).toHaveAttribute("target", "_blank")
      await expect(link).toHaveAttribute("rel", /noopener/)
    }
  })
})

test.describe("004 文章頁", () => {
  test("004-AC8 閱讀時間：中文 1,000 字 3 分鐘、英文 150 個單字 1 分鐘", async ({ page }) => {
    await page.goto("/blog/post-d")
    await expect(page.getByTestId("reading-time")).toHaveText("3 分鐘閱讀")
    await page.goto("/en/blog/post-a")
    await expect(page.getByTestId("reading-time")).toHaveText("1 min read")
  })

  test("004-AC3 點目錄項目捲到對應標題，網址帶錨點", async ({ page }, testInfo) => {
    await gotoHydrated(page, "/blog/post-d")
    let toc = page.getByTestId("toc")
    if (testInfo.project.name === "mobile") {
      toc = page.getByTestId("toc-mobile")
      await toc.locator("summary").click()
    }
    const links = toc.getByRole("link")
    await expect(links).toHaveText(["第一節", "小節", "第二節"])
    const target = links.last()
    const href = (await target.getAttribute("href"))!
    expect(href).toMatch(/^#.+/)
    await target.click()
    // 中文錨點在網址裡會被編碼，解碼後比對
    await expect.poll(() => decodeURIComponent(new URL(page.url()).hash)).toBe(href)
    await expect(page.locator(`[id="${decodeURIComponent(href.slice(1))}"]`)).toBeInViewport()
  })

  test("004-FR7 程式碼區塊有語法高亮，可以複製", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await gotoHydrated(page, "/blog/post-d")
    const body = page.getByTestId("post-body")
    await expect(body.locator("pre.shiki")).toHaveCount(1)
    const button = body.locator("button[data-copy-code]")
    await button.click()
    await expect(button).toHaveText("已複製")
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(copied).toContain('const message = "this code block is not counted in reading time"')
  })

  test("004-FR8 作者卡與相關文章（共同標籤多的優先，不足時補最新）", async ({ page }) => {
    await page.goto("/blog/post-d")
    const author = page.getByTestId("author-card")
    await expect(author.locator("img")).toHaveAttribute("alt", /.+/)
    await expect(author.getByRole("link")).toHaveAttribute("href", "/about")

    const related = page.getByTestId("related")
    await expect(related.getByRole("heading", { level: 2 })).toHaveText("相關文章")
    await expect(related.getByTestId("post-item").getByRole("heading", { level: 3 })).toHaveText(
      ["post-b", "post-g", "post-c"].map((s) => new RegExp(titleOf(s))),
    )
    await expect(related.getByTestId("post-item").last()).toContainText("外部")
  })

  test("004-AC6 分享 → 複製連結：剪貼簿是 canonical 網址，出現「已複製連結」", async ({
    page,
    context,
  }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "桌機瀏覽器（手機改用系統分享面板）")
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await gotoHydrated(page, "/blog/post-d")
    await page.getByRole("button", { name: "分享" }).click()
    await page.getByRole("menuitem", { name: "複製連結" }).click()
    await expect(page.getByRole("status").filter({ hasText: "已複製連結" })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "https://hannahtw.com/blog/post-d",
    )
  })

  test("004-AC7 分享到 LinkedIn、X：新分頁、網址參數帶 canonical 網址", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "桌機瀏覽器（手機改用系統分享面板）")
    for (const [url, canonical] of [
      ["/blog/post-d", "https://hannahtw.com/blog/post-d"],
      ["/en/blog/post-a", "https://hannahtw.com/en/blog/post-a"],
    ] as const) {
      await gotoHydrated(page, url)
      await page.getByRole("button", { name: /分享|Share/ }).click()
      for (const name of ["LinkedIn", "X"]) {
        const item = page.getByRole("menuitem", { name: new RegExp(`^${name}`) })
        await expect(item).toHaveAttribute("target", "_blank")
        await expect(item).toHaveAttribute("rel", /noopener/)
        const href = new URL((await item.getAttribute("href"))!)
        expect(href.searchParams.get("url")).toBe(canonical)
      }
      await page.keyboard.press("Escape")
    }
  })

  test("004 外部文章與不存在的文章沒有站內頁（404）", async ({ page }) => {
    for (const url of ["/blog/post-c", "/blog/not-exist"]) {
      const res = await page.request.get(url)
      expect(res.status()).toBe(404)
    }
  })
})

test.describe("004 發布與 SEO", () => {
  test("004-AC4 外部文章沒有站內頁、不在 sitemap", async ({ page }) => {
    expect(existsSync(`${OUT}/blog/post-c`)).toBe(false)
    expect(await sitemapUrls(page)).not.toContain("/blog/post-c")
  })

  test("004-AC5 草稿沒有頁面，不在列表、篩選與 sitemap", async ({ page }) => {
    expect(existsSync(`${OUT}/blog/post-draft`)).toBe(false)
    for (const url of ["/blog", "/blog?tag=vue"]) {
      await gotoHydrated(page, url)
      await expect(page.locator("main")).not.toContainText("測試草稿")
    }
    const urls = await sitemapUrls(page)
    expect(urls).not.toContain("post-draft")
    expect(urls).not.toContain("/__e2e/")
    expect(urls).toContain("https://hannahtw.com/blog/post-d")
    expect(urls).toContain("https://hannahtw.com/en/blog/post-a")
  })

  test("004-AC9 文章用了 tags.yml 沒有的標籤時，內容檢查回報檔案與標籤", () => {
    // 憲章 V：每條驗收標準都有 Playwright 測試；細節由 tests/unit/contentValidate.test.ts 測
    const root = mkdtempSync(join(tmpdir(), "blog-ac9-"))
    mkdirSync(join(root, "data"))
    writeFileSync(join(root, "data/tags.yml"), "- id: vue\n  name: { zh: Vue, en: Vue }\n")
    for (const lang of ["zh", "en"]) {
      mkdirSync(join(root, `content/${lang}/blog`), { recursive: true })
      writeFileSync(
        join(root, `content/${lang}/about.md`),
        "---\ntitle: t\ndescription: d\nheadline: h\n---\n\n第一段\n\n第二段\n",
      )
    }
    writeFileSync(
      join(root, "content/zh/blog/bad.md"),
      "---\ntitle: 壞文章\ndescription: 標籤錯誤\ndate: 2026-12-01\ntags: [vuejs]\n---\n\n內容\n",
    )
    const errors = validateContent(root, { fixtures: false }).join("\n")
    expect(errors).toContain("content/zh/blog/bad.md")
    expect(errors).toContain("vuejs")
  })

  test("004-FR9 文章頁有自己的 title、description 與 OG 圖", async ({ page }) => {
    await page.goto("/blog/post-d")
    await expect(page).toHaveTitle("測試文章 D · Hannah Wang")
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      "最新的已發布文章",
    )
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article")
    // 沒有 cover 的文章用全站預設圖（cover 的選擇規則見 tests/unit/blog.test.ts 的 ogImageUrl）
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://hannahtw.com/og-default.png",
    )
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    )
    const res = await page.request.get("/og-default.png")
    expect(res.status()).toBe(200)
    expect(res.headers()["content-type"]).toContain("image/png")
  })

  test("004-FR10 文章頁輸出 BlogPosting 結構化資料", async ({ page }) => {
    await page.goto("/blog/post-d")
    const json = await page.locator('script[type="application/ld+json"]').allTextContents()
    const post = json.map((j) => JSON.parse(j)).find((d) => d["@type"] === "BlogPosting")
    expect(post).toMatchObject({
      headline: "測試文章 D",
      description: "最新的已發布文章",
      datePublished: "2026-11-01",
      inLanguage: "zh-TW",
      url: "https://hannahtw.com/blog/post-d",
      author: { "@type": "Person", name: expect.any(String) },
    })
  })
})
