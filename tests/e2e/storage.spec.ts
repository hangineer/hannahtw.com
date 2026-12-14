import { expect, test } from "@playwright/test"

// quickstart §4；008 FR-7a：同意前只允許 localStorage 的必要設定，不寫任何 Cookie
test("切換主題與語系、瀏覽數頁後，沒有 Cookie，localStorage 只有 hannahtw:theme", async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "儲存行為與視窗大小無關")

  await page.goto("/")
  // hydration 前的點擊會被忽略；還沒切換才再點一次
  await expect(async () => {
    if ((await page.locator("html").getAttribute("data-theme")) !== "light") {
      await page.getByRole("button", { name: /切換到淺色/ }).click()
    }
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light", { timeout: 500 })
  }).toPass()

  await page.getByRole("button", { name: "切換語系" }).click()
  await page.getByRole("menuitem", { name: "English" }).click()
  await expect(page).toHaveURL(/\/en$/)

  await page.goto("/en/blog")
  await page.goto("/about")

  expect(await context.cookies()).toEqual([])
  const keys = await page.evaluate(() => Object.keys(localStorage))
  expect(keys).toEqual(["hannahtw:theme"])
})
