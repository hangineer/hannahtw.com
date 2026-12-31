import { expect, test } from "@playwright/test"
import type { TravelPlace } from "../../modules/site-data"
import { countCities, countVisited } from "../../app/utils/travel"
import { gotoHydrated, readYaml } from "./helpers"

// specs/009-travel/spec.md 驗收標準；測試名稱以驗收編號開頭（憲章 V）
// 測試用的建置會設定 E2E_FIXTURES=1：旅行足跡改用 tests/fixtures/data/travel.yml
// （TW 3 座城市、JP 2 座且有一個 IG 連結、HK、MO 各 1 座）。

const places = readYaml<TravelPlace[]>("tests/fixtures/data/travel.yml")

test.describe("009 旅行足跡頁", () => {
  test("009-AC2 統計：去過 3 個國家／地區、7 座城市", async ({ page }) => {
    await gotoHydrated(page, "/travel")
    await expect(page.getByTestId("travel-stats")).toHaveText("去過 3 個國家／地區、7 座城市")
  })

  test("009-AC3 依洲別列出國家與城市；台灣第一個並標示「家」", async ({ page }) => {
    await gotoHydrated(page, "/travel")
    const continents = page.locator("section[aria-labelledby^='continent-'] h3")
    await expect(continents).toHaveText(["亞洲"])

    const items = page.locator("li[data-code]")
    await expect(items).toHaveCount(4)
    await expect(items.first()).toHaveAttribute("data-code", "TW")
    await expect(items.first().getByTestId("home-badge")).toHaveText("家")
    await expect(page.getByTestId("home-badge")).toHaveCount(1)
    await expect(items.first()).toContainText("台北、台中、高雄")
    await expect(page.locator("li[data-code=HK]")).toContainText("香港")
    await expect(page.locator("main")).not.toContainText(/中国|台湾|省|Province of China/)
  })

  test("009-AC3 英文版顯示英文國名、洲名與城市", async ({ page }) => {
    await gotoHydrated(page, "/en/travel")
    await expect(page.locator("section[aria-labelledby^='continent-'] h3")).toHaveText(["Asia"])
    await expect(page.locator("li[data-code=TW]")).toContainText("Taiwan")
    await expect(page.locator("li[data-code=TW]")).toContainText("Taipei, Taichung, Kaohsiung")
    await expect(page.locator("li[data-code=TW]").getByTestId("home-badge")).toHaveText("Home")
    await expect(page.locator("li[data-code=HK]")).toContainText("Hong Kong")
    await expect(page.getByTestId("travel-stats")).toHaveText(
      "Visited 3 countries/regions and 7 cities",
    )
  })

  test("009-AC3 洲排序：亞洲 3、北美 1、歐洲 1 → 亞洲、歐洲、北美洲", async ({ page }) => {
    await gotoHydrated(page, "/__e2e/travel/multi")
    await expect(page.locator("section[aria-labelledby^='continent-'] h3")).toHaveText([
      "亞洲",
      "歐洲",
      "北美洲",
    ])
    await expect(page.locator("li[data-code]").first()).toHaveAttribute("data-code", "TW")
  })

  test("009-AC4 有連結的國家附外部連結，沒有的不附", async ({ page }) => {
    await gotoHydrated(page, "/travel")
    const link = page.locator("li[data-code=JP] a")
    await expect(link).toHaveCount(1)
    await expect(link).toHaveAttribute("target", "_blank")
    await expect(link).toHaveAttribute("rel", /noopener/)
    await expect(link).toHaveAttribute("href", "https://www.instagram.com/p/example/")
    await expect(link).toContainText("IG 貼文")
    await expect(link.locator(".sr-only")).toHaveText("（在新分頁開啟）")
    await expect(page.locator("li[data-code=HK] a")).toHaveCount(0)
  })

  test("009-AC5 統計與清單來自 travel.yml（建置輸出的 HTML）", async ({ page }) => {
    const html = await (await page.request.get("/travel")).text()
    const n = countVisited(places)
    const m = countCities(places)
    expect(html).toContain(`去過 ${n} 個國家／地區、${m} 座城市`)
    for (const p of places) expect(html).toContain(`data-code="${p.code}"`)
  })

  test("009-AC7 沒有旅行紀錄時顯示 0 與空狀態", async ({ page }) => {
    await gotoHydrated(page, "/__e2e/travel/empty")
    await expect(page.getByTestId("travel-stats")).toHaveText("去過 0 個國家／地區、0 座城市")
    await expect(page.getByTestId("travel-empty")).toHaveText("還沒有旅行紀錄")
    await expect(page.locator("li[data-code]")).toHaveCount(0)
  })

  test("009-FR2 地圖依主題顯示一張，有替代文字", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("hannahtw:theme", "light"))
    await gotoHydrated(page, "/travel")
    const light = page.locator('img[src="/images/travel-map-light.svg"]')
    await expect(light).toBeVisible()
    await expect(light).toHaveAttribute("alt", "世界地圖，標示我去過的國家與地區")
    await expect(page.locator('img[src="/images/travel-map-dark.svg"]')).toBeHidden()
  })

  test("009-FR2 深色主題列印時顯示淺色地圖", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("hannahtw:theme", "dark"))
    await gotoHydrated(page, "/travel")
    const dark = page.locator('img[src="/images/travel-map-dark.svg"]')
    const light = page.locator('img[src="/images/travel-map-light.svg"]')
    await expect(dark).toBeVisible()
    await expect(light).toBeHidden()
    await page.emulateMedia({ media: "print" })
    await expect(light).toBeVisible()
    await expect(dark).toBeHidden()
  })

  test("009-FR3 城市名和國名相同時只顯示國名", async ({ page }) => {
    await gotoHydrated(page, "/travel")
    await expect(page.locator("li[data-code=HK]")).toHaveText("香港")
    await expect(page.locator("li[data-code=MO]")).toHaveText("澳門")
    await expect(page.locator("li[data-code=JP]")).toContainText("東京、大阪")

    await gotoHydrated(page, "/en/travel")
    await expect(page.locator("li[data-code=HK]")).toHaveText("Hong Kong")
    await expect(page.locator("li[data-code=MO]")).toHaveText("Macau")
  })

  test("009-FR5 不顯示年份", async ({ page }) => {
    await gotoHydrated(page, "/travel")
    const text = await page.locator("main").innerText()
    expect(text).not.toMatch(/\b(19|20)\d{2}\b/)
  })

  test("009-FR8 頁面結構：一個 h1，標題正確", async ({ page }) => {
    await gotoHydrated(page, "/travel")
    await expect(page).toHaveTitle("旅行足跡 · Hannah Wang")
    await expect(page.locator("h1")).toHaveCount(1)
    await expect(page.locator("h1")).toHaveText("旅行足跡")
  })
})

test.describe("009 入口", () => {
  test("009-AC1 導覽列最後一個連結是「旅行足跡」，在 /travel 時標示目前頁面", async ({
    page,
  }, testInfo) => {
    await gotoHydrated(page, "/travel")
    if (testInfo.project.name === "mobile") {
      await page.getByRole("button", { name: "開啟選單" }).click()
      const link = page.getByRole("dialog").getByRole("navigation").getByRole("link").last()

      await expect(link).toHaveText("旅行足跡")
      await expect(link).toHaveAttribute("href", "/travel")
      await expect(link).toHaveAttribute("aria-current", "page")
      return
    }
    const link = page.getByRole("navigation", { name: "主要導覽" }).getByRole("link").last()
    await expect(link).toHaveText("旅行足跡")
    await expect(link).toHaveAttribute("href", "/travel")
    await expect(link).toHaveAttribute("aria-current", "page")
  })
})
