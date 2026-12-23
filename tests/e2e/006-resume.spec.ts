import { readFileSync } from "node:fs"
import { expect, test, type Page } from "@playwright/test"
import { gotoHydrated } from "./helpers"

// specs/006-resume/spec.md 驗收標準；測試名稱以驗收編號開頭（憲章 V）
// 測試用的建置會設定 E2E_FIXTURES=1：經歷改用 tests/fixtures/data/resume.yml（資料用途見檔案開頭的註解）

const en = JSON.parse(readFileSync("locales/en.json", "utf8"))

/** 目前焦點元素的文字與外框樣式 */
const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null
    if (!el || el === document.body) return null
    const style = getComputedStyle(el)
    return {
      text: (el.getAttribute("aria-label") || el.textContent || "").trim(),
      inMain: !!el.closest("main"),
      href: el.getAttribute("href"),
      outlineStyle: style.outlineStyle,
    }
  })

/** 一直按 Tab，直到焦點的文字符合 match；最多按 max 次 */
async function tabTo(page: Page, match: (text: string) => boolean, max = 40) {
  const seen: string[] = []
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab")
    const info = await focused(page)
    if (info && match(info.text)) return
    seen.push(info?.text ?? "(body)")
  }
  throw new Error(`Tab 找不到目標元素，經過：${seen.join(" | ")}`)
}

test.describe("006 經歷", () => {
  test("006 頁面可以開啟；FR-6a 標題", async ({ page }) => {
    const pages: [string, string][] = [
      ["/resume", "經歷 · Hannah Wang"],
      ["/en/resume", "Resume · Hannah Wang"],
    ]
    for (const [url, title] of pages) {
      const res = await page.goto(url)
      expect(res?.status()).toBe(200)
      await expect(page).toHaveTitle(title)
      await expect(page.locator("h1")).toHaveCount(1)
    }
  })

  test("006-AC5 中文版標題列顯示「6 年經驗」與期望職位", async ({ page }) => {
    await page.goto("/resume")
    const meta = page.getByTestId("resume-meta")
    await expect(meta).toContainText("測試職位")
    await expect(meta).toContainText("6 年經驗")
  })

  test("006-AC1 工作經歷依時間倒序，每筆有公司、職稱、起訖年月與 2～5 點成果", async ({ page }) => {
    await page.goto("/resume")
    const items = page.getByTestId("work-item")
    await expect(items).toHaveCount(3)
    await expect(items.locator("h3")).toHaveText([/現職職稱.*現職公司/, /中間職稱.*中間公司/, /最早職稱.*最早公司/])

    for (let i = 0; i < 3; i++) {
      const count = await items.nth(i).locator("ul > li").count()
      expect(count).toBeGreaterThanOrEqual(2)
      expect(count).toBeLessThanOrEqual(5)
    }
    await expect(items.nth(1).locator("ul > li")).toHaveCount(5)

    // 現職沒有 end：顯示「至今」，而且只有這筆有 data-current
    await expect(items.nth(0)).toContainText("2023/04")
    await expect(items.nth(0)).toContainText("至今")
    await expect(items.nth(0)).toHaveAttribute("data-current", "true")
    await expect(items.nth(1)).not.toHaveAttribute("data-current", "true")
    await expect(items.nth(1).locator("time")).toHaveCount(2)
    await expect(items.nth(1).locator("time").first()).toHaveAttribute("datetime", "2020-07")
    await expect(items.nth(1).locator("time").last()).toHaveAttribute("datetime", "2023-03")
    await expect(items.nth(1)).toContainText("2020/07")
    await expect(items.nth(1)).toContainText("2023/03")
  })

  test("006-AC4 只用鍵盤從首頁進到經歷，並依畫面順序走過所有連結，焦點都看得見", async ({
    page,
  }, testInfo) => {
    await gotoHydrated(page, "/")
    if (testInfo.project.name === "mobile") {
      // 手機版導覽列收在選單裡：先打開選單
      // 選單是 hydrate-on-interaction：焦點到按鈕時才開始 hydrate，太早按 Enter 會沒反應，所以重試到選單打開（同 001）
      await tabTo(page, (text) => text === "開啟選單")
      await expect(async () => {
        await page.keyboard.press("Enter")
        await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2000 })
      }).toPass()
    }
    await tabTo(page, (text) => text === "經歷")
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/\/resume\/?$/)
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true")

    // 主要內容裡所有連結的 DOM 順序（頁面沒有用 CSS 調換連結的位置，所以等於畫面順序）
    const expected = await page
      .locator("main a[href]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("href")))
    expect(expected.length).toBeGreaterThan(0)

    const visited: string[] = []
    for (let i = 0; i < 80 && visited.length < expected.length; i++) {
      await page.keyboard.press("Tab")
      const info = await focused(page)
      if (!info?.inMain) continue
      visited.push(info.href ?? "")
      expect.soft(info.outlineStyle, `${info.text} 的 outline-style`).not.toBe("none")
    }
    expect(visited).toEqual(expected)
  })

  test("006-AC6 區塊依序排列，頁面沒有 PDF 連結", async ({ page }) => {
    await page.goto("/resume")
    const order = await page
      .locator("main section[aria-labelledby]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("aria-labelledby")))
    expect(order).toEqual([
      "resume-title",
      "work-title",
      "talks-title",
      "writing-title",
      "volunteer-title",
      "certifications-title",
    ])
    await expect(page.locator('a[href$=".pdf" i]')).toHaveCount(0)
  })

  test("006-FR5 證照依取得年月新到舊，驗證連結在新分頁開啟", async ({ page }) => {
    await page.goto("/resume")
    const items = page.getByTestId("certification-list").locator("> li")
    await expect(items).toHaveCount(2)
    await expect(items.nth(0)).toContainText("新證照")
    await expect(items.nth(0)).toContainText("新單位")
    await expect(items.nth(0).locator("time")).toHaveAttribute("datetime", "2024-11")
    await expect(items.nth(0)).toContainText("2024/11")
    await expect(items.nth(1)).toContainText("舊證照")
    const link = items.nth(0).locator("a")
    await expect(link).toHaveAttribute("href", "https://example.com/cert")
    await expect(link).toHaveAttribute("target", "_blank")
    await expect(link).toHaveAttribute("rel", /noopener/)
    await expect(items.nth(1).locator("a")).toHaveCount(0)
  })

  test("006-FR5a 志工經歷依最近一次參與年份新到舊，年份由大到小", async ({ page }) => {
    await page.goto("/resume")
    const items = page.getByTestId("volunteer-list").locator("> li")
    await expect(items).toHaveCount(2)
    await expect(items.nth(0)).toContainText("新活動")
    await expect(items.nth(0)).toContainText("新職務")
    await expect(items.nth(0)).toContainText("2024、2023")
    await expect(items.nth(1)).toContainText("舊活動")
    await expect(items.nth(1)).toContainText("舊活動說明")
  })

  test("006-AC5 英文版標題列顯示「6 years of experience」與期望職位", async ({ page }) => {
    await page.goto("/en/resume")
    const meta = page.getByTestId("resume-meta")
    await expect(meta).toContainText("Test Position")
    await expect(meta).toContainText("6 years of experience")
  })

  test("006-AC6 英文版區塊順序與標題、年月格式", async ({ page }) => {
    await page.goto("/en/resume")
    await expect(page.locator("main h2")).toHaveText([
      en.resume.work.title,
      en.about.talks.title,
      en.about.writing.title,
      en.resume.volunteer.title,
      en.resume.certifications.title,
    ])
    const current = page.getByTestId("work-item").first()
    await expect(current).toContainText("Apr 2023")
    await expect(current).toContainText("Present")
    await expect(page.getByTestId("volunteer-list").locator("> li").first()).toContainText(
      "2024, 2023",
    )
  })

  test("006-AC2 列印時導覽列與頁尾隱藏、沒有橫向超出、淺色配色、工作經歷三欄且線與圓點不靠背景色", async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem("hannahtw:theme", "dark"))
    await page.goto("/resume")
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
    await page.emulateMedia({ media: "print" })

    await expect(page.locator("body header").first()).toBeHidden()
    await expect(page.locator("body footer").first()).toBeHidden()

    const result = await page.evaluate(() => {
      const probe = document.createElement("div")
      probe.setAttribute("data-theme", "light")
      probe.style.color = "var(--color-text)"
      document.body.append(probe)
      const light = getComputedStyle(probe).color
      probe.remove()
      const h1 = getComputedStyle(document.querySelector("h1")!).color
      const item = document.querySelector('[data-testid="work-item"]')!
      return {
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        light,
        h1,
        columns: getComputedStyle(item).gridTemplateColumns.trim().split(/\s+/).length,
        // 時間軸的線和圓點用 border 畫（瀏覽器預設不印背景色）：第一筆（現職）的實心圓點、直線都要有邊框
        markers: [...item.querySelectorAll("[aria-hidden=true] > span")].map((el) => {
          const style = getComputedStyle(el)
          return Math.max(parseFloat(style.borderLeftWidth), parseFloat(style.borderTopWidth))
        }),
      }
    })
    expect(result.overflow).toBe(false)
    expect(result.h1).toBe(result.light)
    expect(result.columns).toBe(3)
    expect(result.markers).toEqual([2, 8])
  })
})
