import { expect, test } from "@playwright/test"

// research R6a、contracts §1a：lang、hreflang、canonical 由 layout 統一輸出
test("英文首頁：lang、三個 hreflang 與 canonical", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "head 與視窗大小無關")

  await page.goto("/en")
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.locator('link[rel="alternate"][hreflang="zh-TW"]')).toHaveAttribute(
    "href",
    "https://hannahtw.com",
  )
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
    "href",
    "https://hannahtw.com/en",
  )
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
    "href",
    "https://hannahtw.com",
  )
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://hannahtw.com/en",
  )
})

test('中文首頁：lang="zh-TW"', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "head 與視窗大小無關")

  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-TW")
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://hannahtw.com",
  )
})
