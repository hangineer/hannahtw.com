import { expect, test } from "@playwright/test"

// specs/001-site-shell/spec.md 驗收標準；測試名稱以驗收編號開頭（憲章 V）

test.describe("001 導覽列", () => {
  test("001-AC1 導覽列有五個連結，並標示目前位置", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "桌機版導覽列；手機版見 001-AC2")

    await page.goto("/blog")
    const nav = page.getByRole("navigation", { name: "主要導覽" })
    const links = nav.getByRole("link")
    await expect(links).toHaveText(["關於我", "文章", "作品", "旅行足跡"])

    const blog = nav.getByRole("link", { name: "文章" })
    await expect(blog).toHaveAttribute("aria-current", "page")
    await expect(blog).toHaveAttribute("data-active", "")

    await page.goto("/blog/post-d")
    const blogInner = page
      .getByRole("navigation", { name: "主要導覽" })
      .getByRole("link", { name: "文章" })
    await expect(blogInner).toHaveAttribute("aria-current", "true")
    await expect(blogInner).toHaveAttribute("data-active", "")
  })

  test("001-AC2 手機選單可以開啟，Esc 或點遮罩關閉後焦點回到選單按鈕", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "只在 375 px 手機視窗測試")

    await page.goto("/")
    const button = page.getByRole("button", { name: "開啟選單" })

    await button.click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole("link", { name: "作品" })).toBeVisible()
    await expect(dialog.getByRole("link", { name: "經歷" })).toHaveCount(0)
    await expect(dialog.getByRole("link", { name: "旅行足跡" })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(button).toBeFocused()

    // FR-5：點遮罩也能關閉
    await button.click()
    await expect(dialog).toBeVisible()
    // Reka UI 在開啟後才掛上「點外面關閉」的監聽，所以重試直到生效
    await expect(async () => {
      await page.mouse.click(5, 660)
      await expect(dialog).toBeHidden({ timeout: 500 })
    }).toPass()
    await expect(button).toBeFocused()
  })
})

test.describe("001 頁尾聯絡區", () => {
  for (const path of ["/", "/blog/post-d", "/en/about"]) {
    test(`001-AC3 頁尾有聯絡區，包含 Email、LinkedIn、GitHub（${path}）`, async ({ page }) => {
      await page.goto(path)
      const contact = page.locator("#contact")
      await contact.scrollIntoViewIfNeeded()
      await expect(contact).toBeVisible()
      await expect(contact.locator('a[href^="mailto:"]')).toBeVisible()
      await expect(contact.locator('a[href*="linkedin.com"]')).toBeVisible()
      await expect(contact.locator('a[href*="github.com"]')).toBeVisible()
    })
  }

  test("001-AC4 頁尾 Email 連結為 mailto:hanforwork896@gmail.com", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator('#contact a[href^="mailto:"]')).toHaveAttribute(
      "href",
      "mailto:hanforwork896@gmail.com",
    )
  })

  test('001-AC5 LinkedIn、GitHub 以新分頁開啟並有 rel="noopener"', async ({ page }) => {
    await page.goto("/")
    for (const selector of ['a[href*="linkedin.com"]', 'a[href*="github.com"]']) {
      const link = page.locator(`#contact ${selector}`)
      await expect(link).toHaveAttribute("target", "_blank")
      await expect(link).toHaveAttribute("rel", /noopener/)
    }
  })

  // 建置時以 tests/fixtures/last-updated.json 取代 git 查詢（playwright.config.ts）
  test("001-AC8 頁尾顯示該頁內容的最後更新日期，404 頁沒有", async ({ page }) => {
    await page.goto("/travel")
    await expect(page.locator("footer time")).toHaveText(/2026\/12\/01/)
    await expect(page.locator("footer time")).toHaveAttribute("datetime", "2026-12-01")

    await page.goto("/about")
    await expect(page.locator("footer time")).toHaveText(/2026\/12\/10/)

    await page.goto("/not-exist")
    await expect(page.locator("footer")).toBeVisible()
    await expect(page.locator("footer time")).toHaveCount(0)
  })
})

test.describe("001 深淺色主題", () => {
  test("001-AC6 切換到淺色後重新整理仍是淺色，且載入過程沒有先出現深色", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "主題切換在手機選單內，行為相同，只測桌機")

    // 在 <body> 第一次出現時記錄 <html data-theme>：此時還沒有任何內容被繪製
    await page.addInitScript(() => {
      const w = window as unknown as { __themeAtBody?: string | null }
      new MutationObserver((_, observer) => {
        if (document.body) {
          w.__themeAtBody = document.documentElement.getAttribute("data-theme")
          observer.disconnect()
        }
      }).observe(document, { childList: true, subtree: true })
    })

    await page.goto("/")
    // 頁面是預先渲染的 HTML，Vue 接手（hydration）前的點擊會被忽略；還沒切換才再點一次
    await expect(async () => {
      if ((await page.locator("html").getAttribute("data-theme")) !== "light") {
        await page.getByRole("button", { name: /切換到淺色/ }).click()
      }
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light", { timeout: 500 })
    }).toPass()

    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
    const themeAtBody = await page.evaluate(
      () => (window as unknown as { __themeAtBody?: string | null }).__themeAtBody,
    )
    expect(themeAtBody).toBe("light")
    await expect(page.getByRole("button", { name: "切換到深色" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
  })
})

test.describe("001 404", () => {
  for (const path of ["/not-exist", "/en/not-exist"]) {
    test(`001-AC7 不存在的網址回應 404 並顯示自訂 404 頁（${path}）`, async ({ page }) => {
      const response = await page.goto(path)
      expect(response?.status()).toBe(404)

      const main = page.locator("main")
      await expect(main.getByRole("heading", { level: 1 })).toContainText("找不到這個頁面")
      await expect(main).toContainText("Page not found")
      await expect(main.getByRole("link", { name: "回首頁" })).toHaveAttribute("href", "/")

      // contracts §1a：404 不輸出 hreflang 與 canonical
      await expect(page.locator("link[hreflang]")).toHaveCount(0)
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
    })
  }
})
