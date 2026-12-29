import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { expect, test, type Page } from "@playwright/test"
import { validateContent } from "../../modules/content-validate"
import { validateResume } from "../../modules/site-data"
import { gotoHydrated } from "./helpers"

// specs/007-i18n/spec.md 驗收標準；測試名稱以驗收編號開頭（憲章 V）
// 測試資料：中英文章、作品成對（post-c 外部、post-draft 草稿只有中文），見 specs/004-blog/contracts/ui-contract.md §8

const OUT = ".output/public"
const SITE = "https://hannahtw.com"

/** 網址路徑在建置輸出中有沒有對應的 HTML */
const pageExists = (path: string) => {
  const p = path.replace(/\/$/, "")
  return existsSync(join(OUT, p, "index.html")) || existsSync(join(OUT, `${p}.html`))
}

async function switchTo(page: Page, name: "English" | "中文") {
  // 按鈕名稱依目前語系：「中，切換語系」或「EN, change language」
  await page.getByRole("button", { name: /切換語系|change language/ }).click()
  await page.getByRole("menuitem", { name }).click()
}

const hreflang = (page: Page, lang: string) =>
  page.locator(`link[rel="alternate"][hreflang="${lang}"]`)

// ── US1 切換語系停在同一頁、head 正確 ──
test.describe("US1 切換語系與 head", () => {
  // mobile 專案的視窗是 375 px；語系與 head 和視窗大小無關，只跑 desktop
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 768, "語系與 head 和視窗大小無關")

  test("007-AC1 在 /resume 切換成 EN，停在 /en/resume 且 lang=en", async ({ page }) => {
    await gotoHydrated(page, "/resume")
    await switchTo(page, "English")
    await expect(page).toHaveURL(/\/en\/resume\/?$/)
    await expect(page.locator("html")).toHaveAttribute("lang", "en")
  })

  const PAGES = [
    "/",
    "/about",
    "/blog",
    "/blog/post-d",
    "/blog/page/2",
    "/projects/fixture-a",
    "/resume",
    "/travel",
  ]
  for (const zh of PAGES) {
    const en = zh === "/" ? "/en" : `/en${zh}`
    test(`007-AC2 ${zh} 與 ${en} 都有指向兩個語系的 hreflang`, async ({ page }) => {
      for (const path of [zh, en]) {
        await page.goto(path)
        for (const lang of ["zh-TW", "en", "x-default"]) {
          const href = await hreflang(page, lang).getAttribute("href")
          expect(href, `${path} hreflang=${lang}`).toMatch(new RegExp(`^${SITE}`))
          // 指向的頁面要真的存在（R6）
          expect(pageExists(new URL(href!).pathname), `${path} → ${href}`).toBe(true)
        }
        const zhHref = await hreflang(page, "zh-TW").getAttribute("href")
        const enHref = await hreflang(page, "en").getAttribute("href")
        expect(new URL(zhHref!).pathname.replace(/\/$/, "") || "/").toBe(zh)
        expect(new URL(enHref!).pathname.replace(/\/$/, "")).toBe(en)
      }
    })
  }

  test("007-AC2 404 頁沒有 hreflang 與 canonical", async ({ page }) => {
    await page.goto("/not-exist")
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0)
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
  })

  test("007-AC2 sitemap 中的每個網址都存在", () => {
    for (const file of ["__sitemap__/zh-TW.xml", "__sitemap__/en.xml"]) {
      const xml = readFileSync(join(OUT, file), "utf8")
      const urls = [
        ...xml.matchAll(/<loc>([^<]+)<\/loc>/g),
        ...xml.matchAll(/hreflang="[^"]+"\s+href="([^"]+)"/g),
        ...xml.matchAll(/href="([^"]+)"\s+hreflang="[^"]+"/g),
      ].map((m) => m[1]!)
      expect(urls.length).toBeGreaterThan(0)
      for (const url of urls)
        expect(pageExists(new URL(url).pathname), `${file}：${url}`).toBe(true)
    }
  })

  test("007-FR2 切換時保留查詢字串與 hash", async ({ page }) => {
    await gotoHydrated(page, "/blog?tag=vue#top")
    await switchTo(page, "English")
    await expect(page).toHaveURL(/\/en\/blog\/?\?tag=vue#top$/)
  })

  test("007-AC4 在 /blog/post-d 切換成 EN，停在 /en/blog/post-d，hreflang 互相指向", async ({
    page,
  }) => {
    await gotoHydrated(page, "/blog/post-d")
    await switchTo(page, "English")
    await expect(page).toHaveURL(/\/en\/blog\/post-d\/?$/)
    await expect(hreflang(page, "zh-TW")).toHaveAttribute("href", `${SITE}/blog/post-d`)

    await page.goto("/blog/post-d")
    await expect(hreflang(page, "en")).toHaveAttribute("href", `${SITE}/en/blog/post-d`)
  })
})

// ── US2 內容與 yml 中英成對（細節由 tests/unit/contentValidate.test.ts、siteData.test.ts 測）──
test.describe("US2 中英成對", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 768, "建置檢查與視窗大小無關")

  /** 暫存資料夾：合法的 tags 與中英關於我，其他檔案由測試加入 */
  function site(files: Record<string, string>) {
    const root = mkdtempSync(join(tmpdir(), "i18n-ac3-"))
    const all: Record<string, string> = {
      "data/tags.yml": "- id: vue\n  name: { zh: Vue, en: Vue }\n",
      "content/zh/about.md":
        "---\ntitle: t\ndescription: d\nheadline: h\n---\n\n第一段\n\n第二段\n",
      "content/en/about.md": "---\ntitle: t\ndescription: d\nheadline: h\n---\n\nOne.\n\nTwo.\n",
      // 008：隱私權聲明也在檢查範圍內，直接用正式內容
      "content/zh/privacy.md": readFileSync("content/zh/privacy.md", "utf8"),
      "content/en/privacy.md": readFileSync("content/en/privacy.md", "utf8"),
      ...files,
    }
    for (const [rel, text] of Object.entries(all)) {
      mkdirSync(dirname(join(root, rel)), { recursive: true })
      writeFileSync(join(root, rel), text)
    }
    return root
  }
  const post = (extra = "") =>
    `---\ntitle: 文章\ndescription: 說明\ndate: 2026-12-01\ntags: [vue]\n${extra}---\n\n內容\n`

  test("007-AC3 中文有、英文沒有時建置失敗，列出 content/en/blog/a.md", () => {
    const errors = validateContent(site({ "content/zh/blog/a.md": post() }), { fixtures: false })
    expect(errors.join("\n")).toContain("content/en/blog/a.md")
  })

  test("007-AC3a 只有中文的草稿不檢查；拿掉 draft 後列出 content/en/blog/b.md", () => {
    const draft = site({ "content/zh/blog/b.md": post("draft: true\n") })
    expect(validateContent(draft, { fixtures: false })).toEqual([])
    const published = site({ "content/zh/blog/b.md": post() })
    expect(validateContent(published, { fixtures: false }).join("\n")).toContain(
      "content/en/blog/b.md",
    )
    const enDraft = site({
      "content/zh/blog/b.md": post(),
      "content/en/blog/b.md": post("draft: true\n"),
    })
    expect(validateContent(enDraft, { fixtures: false }).join("\n")).toContain(
      "content/en/blog/b.md",
    )
  })

  test("007-AC3b 只有中文的外部文章：建置成功，只出現在中文列表", async ({ page }) => {
    expect(validateContent(process.cwd(), { fixtures: true })).toEqual([])
    await page.goto("/blog")
    await expect(page.getByTestId("post-item").filter({ hasText: "測試外部文章 C" })).toHaveCount(1)
    await page.goto("/en/blog")
    await expect(page.getByTestId("post-item").filter({ hasText: "測試外部文章 C" })).toHaveCount(0)
  })

  test("007-AC3c resume.yml 的 work[0].role 只有 zh 時，列出 work[0].role.en", () => {
    const L = (zh: string, en: string) => ({ zh, en })
    const errors = validateResume({
      years: 1,
      title: L("前端工程師", "Frontend Engineer"),
      work: [
        {
          company: L("公司", "Company"),
          role: { zh: "前端工程師" },
          start: "2023-04",
          highlights: [L("成果一", "One"), L("成果二", "Two")],
        },
      ],
    })
    expect(errors).toEqual(["data/resume.yml work[0].role.en：缺少英文"])
  })
})

// ── US3 根路徑偵測、同意後記住選擇 ──
const LOCALE_COOKIE = "hannahtw_lang"
const consent = (page: Page, value: "granted" | "denied") =>
  page.addInitScript((v) => localStorage.setItem("hannahtw:consent", v), value)

test.describe("US3 英文瀏覽器", () => {
  test.use({ locale: "en-US" })
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 768, "語系偵測與視窗大小無關")

  test("007-AC5 未同意時開 / 跳到 /en，沒有語系 Cookie；分享的網址不跳轉", async ({
    page,
    context,
  }) => {
    await page.goto("/")
    await expect(page).toHaveURL(/\/en\/?$/)
    expect(await context.cookies()).toEqual([])

    await page.goto("/blog/post-d")
    await expect(page).toHaveURL(/\/blog\/post-d\/?$/)
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-TW")
  })

  test("007-AC5 站內從 EN 切回中文，停在 / 不被彈回 /en", async ({ page }) => {
    await gotoHydrated(page, "/en")
    await switchTo(page, "中文")
    await expect(page).toHaveURL(/localhost:\d+\/?$/)
    await page.waitForTimeout(500)
    await expect(page).toHaveURL(/localhost:\d+\/?$/)
  })

  test("007-AC6 已同意且記住中文時，開 / 停在 /", async ({ page, context, baseURL }) => {
    await consent(page, "granted")
    await context.addCookies([{ name: LOCALE_COOKIE, value: "zh-TW", url: baseURL! }])
    await page.goto("/")
    await expect(page).toHaveURL(/localhost:\d+\/?$/)
  })
})

test.describe("US3 記住選擇", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 768, "語系記憶與視窗大小無關")

  test("007-AC6 已同意時切換成 EN，重新開啟 / 跳到 /en", async ({ page, context }) => {
    await consent(page, "granted")
    await gotoHydrated(page, "/")
    await switchTo(page, "English")
    await expect(page).toHaveURL(/\/en\/?$/)
    const cookie = (await context.cookies()).find((c) => c.name === LOCALE_COOKIE)
    expect(cookie?.value).toBe("en")

    const again = await context.newPage()
    await again.goto("/")
    await expect(again).toHaveURL(/\/en\/?$/)
  })

  test("007-AC6 拒絕時切換成 EN，沒有語系 Cookie", async ({ page, context }) => {
    await consent(page, "denied")
    await gotoHydrated(page, "/")
    await switchTo(page, "English")
    await expect(page).toHaveURL(/\/en\/?$/)
    expect(await context.cookies()).toEqual([])
  })
})
