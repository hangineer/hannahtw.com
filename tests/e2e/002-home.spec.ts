import { readdirSync, readFileSync } from "node:fs"
import { expect, test, type Page } from "@playwright/test"
import { parse } from "yaml"
import type { NowItem, TravelPlace } from "../../modules/site-data"
import { pickNowItems } from "../../app/utils/now"
import { countVisited } from "../../app/utils/travel"

// specs/002-home/spec.md 驗收標準；測試名稱以驗收編號開頭（憲章 V）
// 測試用的建置會設定 E2E_FIXTURES=1：近況和文章改用 tests/fixtures/ 裡的測試資料，結果才固定

const fixtureNow = parse(readFileSync("tests/fixtures/data/now.yml", "utf8")) as NowItem[]
const picked = pickNowItems(fixtureNow)
const zhText = (i: NowItem) =>
  ({
    reading: `在讀《${i.text.zh}》`,
    travel: `最近去了${i.text.zh}`,
    learning: `在學 ${i.text.zh}`,
  })[i.type]

const bubble = (page: Page) => page.getByTestId("status-bubble")
const bubbleText = (page: Page) => bubble(page).locator("p")

/** 等 StatusBubble hydration 完成（開始自動輪播） */
async function openHomeWithClock(page: Page) {
  await page.clock.install()
  await page.goto("/")
  await expect(bubble(page)).toHaveAttribute("data-rotating", "true")
}

test.describe("002 自我介紹與狀態泡泡", () => {
  test("002-AC1 375×667 手機視窗第一個畫面放得下自我介紹", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "只在 375 × 667 手機視窗測試")

    await page.goto("/")
    const main = page.getByRole("main")
    const items = [
      main.getByRole("img", { name: "Hannah Wang" }),
      bubble(page),
      main.getByRole("heading", { level: 1 }),
      main.getByTestId("intro-bio"),
      main.getByRole("link", { name: "經歷 →" }),
      main.getByRole("link", { name: "聯絡 →" }),
    ]
    for (const item of items) {
      const box = await item.boundingBox()
      expect(box, "元素要存在且可見").not.toBeNull()
      expect(box!.y + box!.height).toBeLessThanOrEqual(667)
    }
  })

  test("002-AC2 「經歷」到 /resume，「聯絡」捲到頁尾聯絡區", async ({ page }) => {
    await page.goto("/")
    const main = page.getByRole("main")
    await main.getByRole("link", { name: "聯絡 →" }).click()
    await expect(page.locator("#contact")).toBeInViewport()

    await main.getByRole("link", { name: "經歷 →" }).click()
    await expect(page).toHaveURL(/\/resume\/?$/)

    await page.goto("/en")
    await expect(page.getByRole("main").getByRole("link", { name: "Resume →" })).toHaveAttribute(
      "href",
      /^\/en\/resume\/?$/,
    )
  })

  test("002-AC3 泡泡先顯示「在讀」，每 4 秒依「最近去了 → 在學」輪播", async ({ page }) => {
    expect(picked.map((i) => i.type)).toEqual(["reading", "travel", "learning"])
    await openHomeWithClock(page)

    await expect(bubbleText(page)).toHaveAttribute("aria-live", "polite")
    await expect(bubbleText(page)).toHaveText(zhText(picked[0]!))
    await page.clock.runFor(4000)
    await expect(bubbleText(page)).toHaveText(zhText(picked[1]!))
    await page.clock.runFor(4000)
    await expect(bubbleText(page)).toHaveText(zhText(picked[2]!))
    await page.clock.runFor(4000)
    await expect(bubbleText(page)).toHaveText(zhText(picked[0]!))
  })

  test("002-AC3 滑鼠移入或取得焦點時暫停", async ({ page }) => {
    await openHomeWithClock(page)

    await bubble(page).hover()
    await page.clock.runFor(8000)
    await expect(bubbleText(page)).toHaveText(zhText(picked[0]!))
    await page.mouse.move(0, 0)
    await page.clock.runFor(4000)
    await expect(bubbleText(page)).toHaveText(zhText(picked[1]!))

    await bubble(page).focus()
    await page.clock.runFor(8000)
    await expect(bubbleText(page)).toHaveText(zhText(picked[1]!))
    await bubble(page).blur()
    await page.clock.runFor(4000)
    await expect(bubbleText(page)).toHaveText(zhText(picked[2]!))
  })

  test("002-AC4 減少動態效果時停在第一筆", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.clock.install()
    await page.goto("/")
    await expect(bubble(page)).toHaveAttribute("data-hydrated", "true")
    await expect(bubble(page)).toHaveAttribute("data-rotating", "false")
    await page.clock.runFor(12000)
    await expect(bubbleText(page)).toHaveText(zhText(picked[0]!))
  })

  test("002-AC5 泡泡內容來自 data/now.yml（靜態 HTML 就有）", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto("/")
    await expect(bubbleText(page)).toHaveText(zhText(picked[0]!))
    await expect(bubble(page)).toHaveAttribute("data-count", String(picked.length))
    await context.close()
  })

  test("002-AC11 同類多筆時只顯示 updatedAt 較新的那筆", async ({ page }) => {
    const readings = fixtureNow.filter((i) => i.type === "reading")
    expect(readings).toHaveLength(2)
    const older = readings.reduce((a, b) => (a.updatedAt < b.updatedAt ? a : b))

    await openHomeWithClock(page)
    for (let i = 0; i < picked.length; i++) {
      await expect(bubbleText(page)).not.toContainText(older.text.zh)
      await page.clock.runFor(4000)
    }
    await expect(bubble(page)).toHaveAttribute("data-count", "3")
  })

  test("002-AC12 只有一筆時不輪播；0 筆時不顯示泡泡但漸層框仍在", async ({ page }) => {
    await page.clock.install()
    await page.goto("/__e2e/home/now-single")
    await expect(bubble(page)).toHaveAttribute("data-hydrated", "true")
    await expect(bubble(page)).toHaveAttribute("data-count", "1")
    await expect(bubble(page)).toHaveAttribute("data-rotating", "false")
    const text = await bubbleText(page).textContent()
    await page.clock.runFor(8000)
    await expect(bubbleText(page)).toHaveText(text!)

    await page.goto("/__e2e/home/now-empty")
    await expect(page.getByTestId("avatar-ring")).toBeVisible()
    await expect(bubble(page)).toHaveCount(0)
  })
})

// ── US2 最新文章（fixtures：中文 4 篇已發布 + 1 篇 draft；英文 2 篇）──
type FixturePost = {
  title: string
  date: string | Date
  tags: string[]
  draft?: boolean
  external?: string
}
function fixturePosts(lang: "zh" | "en") {
  const dir = `tests/fixtures/content/${lang}/blog`
  return readdirSync(dir)
    .map((f) => parse(readFileSync(`${dir}/${f}`, "utf8").split("---")[1]!) as FixturePost)
    .map((p) => ({
      ...p,
      date: (p.date instanceof Date ? p.date.toISOString() : p.date).slice(0, 10),
    }))
    .filter((p) => !p.draft)
    .sort((a, b) => b.date.localeCompare(a.date))
}
const tags = parse(readFileSync("data/tags.yml", "utf8")) as { id: string; name: { zh: string } }[]

test.describe("002 最新文章", () => {
  test("002-AC9 有 3 篇以上時顯示最新 3 篇，由新到舊", async ({ page }) => {
    const expected = fixturePosts("zh").slice(0, 3)
    await page.goto("/")
    const section = page.getByRole("region", { name: "最新文章" })
    const items = section.getByTestId("post-item")
    await expect(items).toHaveCount(3)
    await expect(items.getByRole("heading", { level: 3 })).toHaveText(
      expected.map((p) => new RegExp(p.title)),
    )
    await expect(section).not.toContainText("測試草稿")
    await expect(section.getByRole("link", { name: "看全部文章 →" })).toHaveAttribute(
      "href",
      /^\/blog\/?$/,
    )

    for (const [i, p] of expected.entries()) {
      const item = items.nth(i)
      await expect(item.locator("time")).toHaveAttribute("datetime", p.date)
      for (const id of p.tags) {
        await expect(item).toContainText(tags.find((t) => t.id === id)!.name.zh)
      }
      const link = item.getByRole("link")
      if (p.external) {
        await expect(item).toContainText("外部")
        await expect(link).toHaveAttribute("href", p.external)
        await expect(link).toHaveAttribute("target", "_blank")
        await expect(link).toHaveAttribute("rel", /noopener/)
      } else {
        await expect(link).toHaveAttribute("href", /^\/blog\/[^/]+\/?$/)
      }
    }
  })

  test("002-AC10 只有 2 篇時顯示 2 篇；0 篇時沒有最新文章區塊", async ({ page }) => {
    expect(fixturePosts("en")).toHaveLength(2)
    await page.goto("/en")
    const section = page.getByRole("region", { name: "Latest posts" })
    await expect(section.getByTestId("post-item")).toHaveCount(2)
    await expect(section.getByRole("link", { name: "All posts →" })).toHaveAttribute(
      "href",
      /^\/en\/blog\/?$/,
    )
    await expect(section.getByTestId("post-item").first().getByRole("link")).toHaveAttribute(
      "href",
      /^\/en\/blog\/[^/]+\/?$/,
    )

    await page.goto("/__e2e/home/posts-empty")
    await expect(page.locator("#posts-title")).toHaveCount(0)
    await expect(page.getByRole("link", { name: "看全部文章 →" })).toHaveCount(0)
  })
})

// ── US3 提供的服務 ──
type ServiceData = { id: string; title: { zh: string; en: string }; action: string; url?: string }
const services = parse(readFileSync("data/services.yml", "utf8")) as ServiceData[]
const EMAIL = "hanforwork896@gmail.com"

/** 記錄頁面送出的分析事件，讓測試檢查事件名稱與內容；也擋掉 mailto，避免真的開郵件程式 */
async function collectTrack(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __track: unknown[] }
    w.__track = []
    window.addEventListener("hannahtw:track", (e) => w.__track.push((e as CustomEvent).detail))
    // 點 mailto 不要真的離開頁面
    document.addEventListener("click", (e) => {
      const a = (e.target as Element).closest("a")
      if (a?.href.startsWith("mailto:")) e.preventDefault()
    })
  })
  return () => page.evaluate(() => (window as unknown as { __track: unknown[] }).__track)
}

/** 開頁並等 Vue hydration 完成（點擊事件的 track() 要 hydration 後才會掛上） */
async function gotoHydrated(page: Page, url: string) {
  await page.goto(url)
  await expect(bubble(page)).toHaveAttribute("data-hydrated", "true")
}

test.describe("002 提供的服務", () => {
  test("002-AC6 顯示 6 張卡片，順序與 data/services.yml 相同", async ({ page }, testInfo) => {
    await page.goto("/")
    const section = page.getByRole("region", { name: "提供的服務" })
    const cards = section.getByRole("listitem")
    await expect(cards).toHaveCount(6)
    await expect(cards.getByRole("heading", { level: 3 })).toHaveText(
      services.map((s) => s.title.zh),
    )
    await expect(section.getByRole("link", { name: "聊聊合作 →" })).toHaveAttribute(
      "href",
      "#contact",
    )

    const ys = await Promise.all(
      [0, 1, 2, 3].map(async (i) => (await cards.nth(i).boundingBox())!.y),
    )
    if (testInfo.project.name === "mobile") {
      expect(new Set(ys).size).toBe(4) // 單欄
    } else {
      expect(ys[0]).toBe(ys[1])
      expect(ys[1]).toBe(ys[2]) // 一列 3 張
      expect(ys[3]).toBeGreaterThan(ys[0]!)
    }
  })

  test("002-AC7 中文版「講者與主持」開啟帶主旨的 mailto", async ({ page }) => {
    const events = await collectTrack(page)
    await gotoHydrated(page, "/")
    const card = page.locator('[data-service-id="speaking-hosting"]')
    await expect(card).toHaveAttribute(
      "href",
      `mailto:${EMAIL}?subject=${encodeURIComponent("講者與主持")}`,
    )
    await card.click()
    expect(await events()).toContainEqual({
      event: "email_click",
      props: { source: "service_card", topic: "speaking-hosting" },
    })
  })

  test("002-AC8 「職涯諮詢」在新分頁開啟 Google 表單", async ({ page, context }) => {
    const career = services.find((s) => s.action === "url")!
    expect(career.url).toBe(
      "https://docs.google.com/forms/d/e/1FAIpQLSfW4O1K8rIxh24MvNBNxT382dmlvsJiKY7Hl5BUjE3OYVwvQQ/viewform",
    )
    const events = await collectTrack(page)
    await context.route("https://docs.google.com/**", (route) => route.fulfill({ body: "form" }))
    await gotoHydrated(page, "/")
    const card = page.locator(`[data-service-id="${career.id}"]`)
    await expect(card).toHaveAttribute("href", career.url!)
    await expect(card).toHaveAttribute("target", "_blank")
    await expect(card).toHaveAttribute("rel", /noopener/)

    const popup = context.waitForEvent("page")
    await card.click()
    await (await popup).close()
    expect(await events()).toContainEqual({
      event: "career_form_click",
      props: { source: "home" },
    })
  })

  test("002-AC13 英文版 mailto 主旨用英文名稱，事件 topic 與中文版相同", async ({ page }) => {
    const speaking = services.find((s) => s.id === "speaking-hosting")!
    const events = await collectTrack(page)
    await gotoHydrated(page, "/en")
    const card = page.locator('[data-service-id="speaking-hosting"]')
    await expect(card).toHaveAttribute(
      "href",
      `mailto:${EMAIL}?subject=${encodeURIComponent(speaking.title.en)}`,
    )
    await card.click()
    expect(await events()).toContainEqual({
      event: "email_click",
      props: { source: "service_card", topic: "speaking-hosting" },
    })
  })
})

// ── US4 旅行足跡預覽 ──
test.describe("002 旅行足跡預覽", () => {
  const places = parse(readFileSync("data/travel.yml", "utf8")) as TravelPlace[]
  const n = countVisited(places)

  test("002-FR15 顯示去過的國家數（V1.1 前不是連結），地圖隨主題切換", async ({ page }) => {
    test.skip(n === 0, "data/travel.yml 沒有台灣以外的地點時區塊不輸出")

    await page.goto("/")
    const section = page.getByRole("region", { name: "旅行足跡" })
    // FR-16：V1.1 前是純文字，不連出去，也沒有「→」
    await expect(section.getByTestId("travel-count")).toHaveText(`去過 ${n} 個國家／地區`)
    await expect(section.getByRole("link")).toHaveCount(0)

    const dark = section.locator('img[src="/images/travel-map-dark.svg"]')
    const light = section.locator('img[src="/images/travel-map-light.svg"]')
    for (const img of [dark, light]) {
      await expect(img).toHaveAttribute("loading", "lazy")
      await expect(img).toHaveAttribute("alt", "世界地圖，標示我去過的國家與地區")
    }
    await dark.scrollIntoViewIfNeeded()
    await expect(dark).toBeVisible()
    await expect(light).toBeHidden()
    // 延遲載入：捲到畫面內後才下載，確認檔案真的存在
    await expect
      .poll(() => dark.evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThan(0)

    await page.evaluate(() => localStorage.setItem("hannahtw:theme", "light"))
    await page.reload()
    await expect(section.locator('img[src="/images/travel-map-light.svg"]')).toBeVisible()
    await expect(section.locator('img[src="/images/travel-map-dark.svg"]')).toBeHidden()

    await page.goto("/en")
    const en = page.getByRole("region", { name: "Travels" })
    await expect(en.getByTestId("travel-count")).toHaveText(/^Visited \d+ countr/)
    await expect(en.getByRole("link")).toHaveCount(0)
  })
})

// ── 頁面結構 ──
test("002 頁面結構：單一 h1，區塊依序為自我介紹、最新文章、服務、旅行", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)
  const order = await page
    .locator("main section[aria-labelledby]")
    .evaluateAll((els) => els.map((el) => el.getAttribute("aria-labelledby")))
  expect(order).toEqual(["intro-title", "posts-title", "services-title", "travel-title"])
})
