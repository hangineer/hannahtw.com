import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { openServiceDialog } from "./helpers"

// 憲章 II：WCAG 2.1 AA，0 個 critical／serious 問題；深色與淺色都要測
const PAGES = [
  "/",
  "/about",
  "/en/about",
  "/blog",
  "/blog/post-d",
  "/projects",
  "/projects/fixture-a",
  "/en/projects",
  "/en/projects/fixture-b",
  "/__e2e/projects/empty",
  "/en",
  "/travel",
  "/en/travel",
  "/privacy",
  "/en/privacy",
  "/not-exist",
]

async function expectNoSerious(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  const serious = results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  )
  expect(
    serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([])
}

/**
 * specs/002-home T095：首頁泡泡每 4 秒淡入換字，axe 量到淡入中的半透明文字會誤報對比不足。
 * 掃描前把滑鼠移到泡泡上讓它暫停輪播，再等淡入動畫播完。
 */
async function settleStatusBubble(page: Page) {
  const bubble = page.getByTestId("status-bubble")
  if (!(await bubble.count())) return
  await expect(bubble).toHaveAttribute("data-hydrated", "true")
  await bubble.hover()
  await expect(bubble).toHaveAttribute("data-paused", "true")
  await bubble
    .locator(".bubble-text")
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
}

for (const theme of ["dark", "light"] as const) {
  for (const path of PAGES) {
    test(`a11y ${theme} ${path}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("hannahtw:theme", t), theme)
      await page.goto(path)
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
      await settleStatusBubble(page)

      await expectNoSerious(page)
    })
  }

  // specs/002-home T091：服務視窗開著時也要通過
  test(`a11y ${theme} 服務視窗`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("hannahtw:theme", t), theme)
    await openServiceDialog(page, "speaking-hosting", "/")
    await expectNoSerious(page)
  })
}
