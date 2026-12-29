import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { expect, test, type Page } from "@playwright/test"
import { validateContent } from "../../modules/content-validate"
import { gotoHydrated } from "./helpers"

// specs/005-projects/spec.md 驗收標準；測試名稱以驗收編號開頭（憲章 V）
// 測試用的建置會設定 E2E_FIXTURES=1：作品改用 tests/fixtures/content/ 的 fixture-a～e，
// 順序 A → B → C → D → E，類別與技術標籤見 specs/005-projects/contracts/ui-contract.md §7。

const ORDER = ["a", "b", "c", "d", "e"].map((k) => `/projects/fixture-${k}`)
const SECTIONS_ZH = ["背景", "我的角色", "技術挑戰與解法", "成果"]
const SECTIONS_EN = ["Background", "My Role", "Challenges & Solutions", "Outcome"]

const cards = (page: Page) => page.getByTestId("project-list").locator("article")
/** 卡片名稱連結的網址，依畫面順序 */
const cardPaths = (page: Page) =>
  cards(page)
    .locator("h3 a")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")))

/** 建一個最小的網站資料夾給 validateContent 檢查（AC9、AC11、AC12 的建置失敗部分） */
function siteWithProject(
  overrides: Record<string, string>,
  body: string,
  links = "links:\n  - label: GitHub\n    url: https://github.com/example/x\n",
) {
  const root = mkdtempSync(join(tmpdir(), "projects-"))
  mkdirSync(join(root, "data"))
  writeFileSync(join(root, "data/tags.yml"), "- id: vue\n  name: { zh: Vue, en: Vue }\n")
  mkdirSync(join(root, "public/images"), { recursive: true })
  writeFileSync(join(root, "public/images/c.avif"), "")
  writeFileSync(join(root, "public/images/c.webp"), "")
  for (const lang of ["zh", "en"]) {
    mkdirSync(join(root, `content/${lang}/projects`), { recursive: true })
    writeFileSync(
      join(root, `content/${lang}/about.md`),
      "---\ntitle: t\ndescription: d\nheadline: h\n---\n\n第一段\n\n第二段\n",
    )
    // 008：隱私權聲明也在檢查範圍內，直接用正式內容
    writeFileSync(
      join(root, `content/${lang}/privacy.md`),
      readFileSync(`content/${lang}/privacy.md`),
    )
  }
  const valid = {
    title: "壞作品",
    summary: "一句說明",
    cover: "/images/c",
    coverAlt: "封面",
    category: "[work]",
    tech: "[vue]",
    period: "2024-03 – 至今",
    role: "前端",
    featured: "false",
    order: "1",
  }
  const base = { ...valid, ...overrides }
  const lines = Object.entries(base).map(([k, v]) => `${k}: ${v}`)
  writeFileSync(
    join(root, "content/zh/projects/bad.md"),
    `---\n${lines.join("\n")}\n${links}---\n\n${body}\n`,
  )
  // 007 FR-5：中英成對，補一份合法的英文版，讓檢查只反映中文版的問題
  const enLines = Object.entries({ ...valid, period: "2024-03 – present" }).map(
    ([k, v]) => `${k}: ${v}`,
  )
  writeFileSync(
    join(root, "content/en/projects/bad.md"),
    `---\n${enLines.join("\n")}\n${links}---\n\n${sections(SECTIONS_EN)}\n`,
  )
  return validateContent(root, { fixtures: false }).join("\n")
}
const sections = (titles: string[]) => titles.map((t) => `## ${t}\n\n一段。`).join("\n\n")

test.describe("005 作品列表", () => {
  test("005-FR1 作品依 order、期間排列", async ({ page }) => {
    await page.goto("/projects")
    await expect(page.getByRole("heading", { level: 1, name: "作品" })).toBeVisible()
    expect(await cardPaths(page)).toEqual(ORDER)
  })

  test("005-AC1 列表卡片顯示作品的類別，關於我的精選作品不顯示", async ({ page }) => {
    await page.goto("/projects")
    const b = cards(page).filter({ hasText: "測試作品 B" })
    await expect(b.getByTestId("project-category")).toHaveText("工作 · 社群")
    await expect(page.getByRole("main").getByRole("button")).toHaveCount(0)

    await page.goto("/en/projects")
    const enB = cards(page).filter({ hasText: "Fixture Project B" })
    await expect(enB.getByTestId("project-category")).toHaveText("Work · Community")

    await page.goto("/about")
    await expect(page.getByTestId("project-category")).toHaveCount(0)
  })

  test("005-AC4 列表卡片的封面有替代文字並延遲載入", async ({ page }) => {
    await page.goto("/projects")
    const imgs = cards(page).locator("img")
    await expect(imgs).toHaveCount(5)
    for (const img of await imgs.all()) {
      await expect(img).toHaveAttribute("alt", "測試封面")
      await expect(img).toHaveAttribute("loading", "lazy")
    }
  })

  test("005-AC9 有文章的技術標籤連到文章列表，沒有文章的只顯示文字", async ({ page }) => {
    await page.goto("/projects")
    const a = cards(page).filter({ hasText: "測試作品 A" })
    await expect(a.getByRole("link", { name: "Vue" })).toHaveAttribute("href", "/blog?tag=vue")
    await expect(a.getByText("職涯", { exact: true })).toBeVisible()
    await expect(a.getByRole("link", { name: "職涯" })).toHaveCount(0)

    await page.goto("/en/projects")
    const enA = cards(page).filter({ hasText: "Fixture Project A" })
    await expect(enA.getByRole("link", { name: "Vue" })).toHaveAttribute("href", "/en/blog?tag=vue")
    await expect(enA.getByRole("link", { name: "Career" })).toHaveCount(0)
  })

  test("005-AC9 技術標籤不在 tags.yml 時，內容檢查回報作品與標籤", () => {
    expect(siteWithProject({}, sections(SECTIONS_ZH))).toBe("")
    const bad = siteWithProject({ tech: "[vuejs]" }, sections(SECTIONS_ZH))
    expect(bad).toContain("content/zh/projects/bad.md")
    expect(bad).toContain("vuejs")
  })

  test("005-AC14 沒有任何作品時顯示「還沒有作品」", async ({ page }) => {
    await page.goto("/__e2e/projects/empty")
    await expect(page.getByTestId("project-empty")).toHaveText("還沒有作品")
    await expect(page.getByTestId("project-list")).toHaveCount(0)
  })

  test("005-FR4 桌機 3 欄、平板 2 欄、手機 1 欄", async ({ page }) => {
    const columns = async (width: number) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto("/projects")
      const ys = await cards(page).evaluateAll((els) =>
        els.slice(0, 3).map((el) => Math.round(el.getBoundingClientRect().top)),
      )
      return ys.filter((y) => y === ys[0]).length
    }
    expect(await columns(1280)).toBe(3)
    expect(await columns(768)).toBe(2)
    expect(await columns(375)).toBe(1)
  })
})

test.describe("005 作品詳細頁", () => {
  test("005-AC2 每個詳細頁都有背景、我的角色、技術挑戰與解法、成果", async ({ page }) => {
    for (const path of ORDER) {
      await page.goto(path)
      const h2 = await page.getByTestId("project-body").locator("h2").allTextContents()
      expect(h2.map((t) => t.trim())).toEqual(SECTIONS_ZH)
    }
    await page.goto("/en/projects/fixture-b")
    const h2 = await page.getByTestId("project-body").locator("h2").allTextContents()
    expect(h2.map((t) => t.trim())).toEqual(SECTIONS_EN)
  })

  test("005-AC3 外部連結在新分頁開啟並有 rel=noopener", async ({ page }) => {
    await page.goto("/projects/fixture-a")
    const links = page.locator("section[aria-labelledby=project-links-title] a")
    await expect(links).not.toHaveCount(0)
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute("target", "_blank")
      await expect(link).toHaveAttribute("rel", /noopener/)
    }
  })

  test("005-AC5 上一個／下一個依列表順序，首尾不循環", async ({ page }) => {
    const nav = page.getByTestId("project-nav")
    await page.goto("/projects/fixture-b")
    await expect(nav.locator("a[rel=prev]")).toHaveAttribute("href", "/projects/fixture-a")
    await expect(nav.locator("a[rel=next]")).toHaveAttribute("href", "/projects/fixture-c")

    await page.goto("/projects/fixture-a")
    await expect(nav.locator("a[rel=prev]")).toHaveCount(0)
    await expect(nav.locator("a[rel=next]")).toHaveAttribute("href", "/projects/fixture-b")

    await page.goto("/projects/fixture-e")
    await expect(nav.locator("a[rel=prev]")).toHaveAttribute("href", "/projects/fixture-d")
    await expect(nav.locator("a[rel=next]")).toHaveCount(0)
  })

  test("005-AC6 從列表點進詳細頁，上一個／下一個依全部作品的順序", async ({ page }) => {
    await gotoHydrated(page, "/projects")
    await cards(page).getByRole("link", { name: "測試作品 C" }).click()
    await expect(page).toHaveURL(/\/projects\/fixture-c\/?$/)
    const nav = page.getByTestId("project-nav")
    await expect(nav.locator("a[rel=prev]")).toHaveAttribute("href", "/projects/fixture-b")
    await expect(nav.locator("a[rel=next]")).toHaveAttribute("href", "/projects/fixture-d")
  })

  test("005-FR5 內文的程式碼區塊可以複製（畫面不 hydrate，用事件委派）", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await gotoHydrated(page, "/projects/fixture-a")
    const button = page.getByTestId("project-body").locator("button[data-copy-code]")
    await button.click()
    await expect(button).toHaveText("已複製")
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(copied).toContain('const message = "copy from project page"')
  })

  test("005-AC11 每個詳細頁都有「連結」段落；沒有 links 時內容檢查失敗", async ({ page }) => {
    for (const path of ORDER) {
      await page.goto(path)
      const section = page.locator("section[aria-labelledby=project-links-title]")
      await expect(section.getByRole("heading", { level: 2, name: "連結" })).toBeVisible()
      await expect(section.locator("a")).not.toHaveCount(0)
    }
    const errors = siteWithProject({}, sections(SECTIONS_ZH), "")
    expect(errors).toContain("content/zh/projects/bad.md")
    expect(errors).toContain("links")
  })

  test("005-AC12 缺少段落時內容檢查回報作品與標題", () => {
    const errors = siteWithProject({}, sections(["背景", "我的角色", "成果"]))
    expect(errors).toContain("content/zh/projects/bad.md")
    expect(errors).toContain("缺少「## 技術挑戰與解法」")
  })

  test("005-AC13 有封面 jpg 時用它當分享圖，沒有時用全站預設圖", async ({ page }) => {
    await page.goto("/projects/fixture-a")
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://hannahtw.com/images/fixtures/project-a.jpg",
    )
    await page.goto("/projects/fixture-b")
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://hannahtw.com/og-default.png",
    )
    for (const path of ["/images/fixtures/project-a.jpg", "/og-default.png"])
      expect((await page.request.get(path)).status()).toBe(200)
  })

  test("005-FR10 詳細頁有自己的 title 與 description；不存在的作品 404", async ({ page }) => {
    await page.goto("/projects/fixture-b")
    await expect(page).toHaveTitle("測試作品 B · Hannah Wang")
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      "測試用的一句說明",
    )
    const res = await page.request.get("/projects/not-exist")
    expect(res.status()).toBe(404)
  })
})
