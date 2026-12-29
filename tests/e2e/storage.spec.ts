import { expect, test } from "@playwright/test"
import { FIRST_VISIT, gotoHydrated } from "./helpers"

// 首次造訪（覆寫 playwright.config.ts 預設的「已拒絕」）
test.use({ storageState: FIRST_VISIT })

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

// 008-AC4、data-model StoragePolicy：拒絕後只有兩項必要設定
test("008-AC4 選擇拒絕並瀏覽數頁、切換主題與語系後，沒有 Cookie，localStorage 只有同意選擇與主題", async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "儲存行為與視窗大小無關")

  await gotoHydrated(page, "/")
  await page
    .getByRole("region", { name: "Cookie 同意" })
    .getByRole("button", { name: "拒絕" })
    .click()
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
  await page.goto("/privacy")

  expect(await context.cookies()).toEqual([])
  const keys = await page.evaluate(() => Object.keys(localStorage).sort())
  expect(keys).toEqual(["hannahtw:consent", "hannahtw:theme"])
})
