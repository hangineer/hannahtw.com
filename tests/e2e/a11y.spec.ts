import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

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
  "/resume",
  "/en/resume",
  "/privacy",
  "/en/privacy",
  "/not-exist",
]

for (const theme of ["dark", "light"] as const) {
  for (const path of PAGES) {
    test(`a11y ${theme} ${path}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("hannahtw:theme", t), theme)
      await page.goto(path)
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme)

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
      const serious = results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      )
      expect(
        serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
      ).toEqual([])
    })
  }
}
