import { readFileSync } from "node:fs"
import { expect, test, type Page } from "@playwright/test"
import { parse } from "yaml"
import type { NowItem } from "../../modules/site-data"
import { pickNowItems } from "../../app/utils/now"
import { collectTrack, fixturePosts, gotoHydrated, nowText, openServiceDialog } from "./helpers"

// specs/002-home/spec.md 驗收標準；測試名稱以驗收編號開頭（憲章 V）
// 測試用的建置會設定 E2E_FIXTURES=1：近況和文章改用 tests/fixtures/ 裡的測試資料，結果才固定

const fixtureNow = parse(readFileSync("tests/fixtures/data/now.yml", "utf8")) as NowItem[]
const picked = pickNowItems(fixtureNow)
const zhText = (i: NowItem) => nowText(i)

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
      main.getByRole("link", { name: "關於我 →" }),
      main.getByRole("link", { name: "聯絡 →" }),
    ]
    for (const item of items) {
      const box = await item.boundingBox()
      expect(box, "元素要存在且可見").not.toBeNull()
      expect(box!.y + box!.height).toBeLessThanOrEqual(667)
    }
  })

  test("002-AC2 「關於我」到 /about，「聯絡」捲到頁尾聯絡區", async ({ page }) => {
    await page.goto("/")
    const main = page.getByRole("main")
    await main.getByRole("link", { name: "聯絡 →" }).click()
    await expect(page.locator("#contact")).toBeInViewport()

    await main.getByRole("link", { name: "關於我 →" }).click()
    await expect(page).toHaveURL(/\/about\/?$/)

    await page.goto("/en")
    await expect(page.getByRole("main").getByRole("link", { name: "About →" })).toHaveAttribute(
      "href",
      /^\/en\/about\/?$/,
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
})

// ── US2 最新文章（fixtures 見 tests/e2e/004-blog.spec.ts 檔頭；「只有 2 篇」用 /__e2e/home/posts-two）──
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
    await page.goto("/__e2e/home/posts-two")
    const section = page.locator("section[aria-labelledby=posts-title]")
    await expect(section.getByTestId("post-item")).toHaveCount(2)
    await expect(section.getByRole("link", { name: "看全部文章 →" })).toHaveAttribute(
      "href",
      /^\/blog\/?$/,
    )

    await page.goto("/__e2e/home/posts-empty")
    await expect(page.locator("#posts-title")).toHaveCount(0)
    await expect(page.getByRole("link", { name: "看全部文章 →" })).toHaveCount(0)
  })
})

// ── US3 提供的服務 ──
type L10n = { zh: string; en: string }
type ServiceData = {
  id: string
  title: L10n
  description: L10n
  details: L10n[]
  proofs?: { text: L10n; url?: string }[]
  action: string
  url?: string
}
const services = parse(readFileSync("data/services.yml", "utf8")) as ServiceData[]
const EMAIL = "hanforwork896@gmail.com"

test.describe("002 提供的服務", () => {
  test("002-AC6 卡片張數與順序同 data/services.yml", async ({ page }, testInfo) => {
    await page.goto("/")
    const section = page.getByRole("region", { name: "提供的服務" })
    const cards = section.getByRole("listitem")
    await expect(cards).toHaveCount(services.length)
    await expect(cards.getByRole("heading", { level: 3 })).toHaveText(
      services.map((s) => s.title.zh),
    )
    await expect(section.getByRole("link", { name: "聊聊合作 →" })).toHaveAttribute(
      "href",
      "#contact",
    )

    // 版面（FR-11）至少要 4 張才看得出「一列 3 張、第 4 張換列」
    if (services.length < 4) return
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

  test("002-AC7 中文版「講者與主持」：開視窗後點「寫信給我」開啟帶主旨的 mailto", async ({
    page,
  }) => {
    const events = await collectTrack(page)
    const dialog = await openServiceDialog(page, "speaking-hosting", "/")
    const cta = dialog.getByTestId("service-cta")
    await expect(cta).toHaveText("寫信給我")
    await expect(cta).toHaveAttribute(
      "href",
      `mailto:${EMAIL}?subject=${encodeURIComponent("講者與主持")}`,
    )
    await cta.click()
    expect(await events()).toContainEqual({
      event: "email_click",
      props: { source: "service_card", topic: "speaking-hosting" },
    })
  })

  test("002-AC8 「職涯諮詢」：開視窗後點「填表預約」在新分頁開啟 Google 表單", async ({
    page,
    context,
  }) => {
    const career = services.find((s) => s.action === "url")!
    expect(career.url).toBe(
      "https://docs.google.com/forms/d/e/1FAIpQLSfW4O1K8rIxh24MvNBNxT382dmlvsJiKY7Hl5BUjE3OYVwvQQ/viewform",
    )
    const events = await collectTrack(page)
    await context.route("https://docs.google.com/**", (route) => route.fulfill({ body: "form" }))
    const dialog = await openServiceDialog(page, career.id, "/")
    const cta = dialog.getByTestId("service-cta")
    await expect(cta).toContainText("填表預約")
    await expect(cta).toHaveAttribute("href", career.url!)
    await expect(cta).toHaveAttribute("target", "_blank")
    await expect(cta).toHaveAttribute("rel", /noopener/)

    const popup = context.waitForEvent("page")
    await cta.click()
    await (await popup).close()
    expect(await events()).toContainEqual({
      event: "career_form_click",
      props: { source: "home" },
    })
  })

  test("002-AC13 英文版 mailto 主旨用英文名稱，事件 topic 與中文版相同", async ({ page }) => {
    const speaking = services.find((s) => s.id === "speaking-hosting")!
    const events = await collectTrack(page)
    const dialog = await openServiceDialog(page, "speaking-hosting", "/en")
    const cta = dialog.getByTestId("service-cta")
    await expect(cta).toHaveAttribute(
      "href",
      `mailto:${EMAIL}?subject=${encodeURIComponent(speaking.title.en)}`,
    )
    await cta.click()
    expect(await events()).toContainEqual({
      event: "email_click",
      props: { source: "service_card", topic: "speaking-hosting" },
    })
  })
})

// ── US5 服務視窗（2026-12-30） ──
test.describe("002 服務視窗", () => {
  test("002-AC14 點卡片開啟對應的視窗，內容依序排列，送出 service_open", async ({
    page,
    context,
  }) => {
    const events = await collectTrack(page)
    await gotoHydrated(page, "/")
    for (const s of services) {
      const pagesBefore = context.pages().length
      const dialog = await openServiceDialog(page, s.id)
      await expect(dialog.getByRole("heading", { level: 2 })).toHaveText(s.title.zh)
      // 內容順序：說明 → 服務內容 → 經驗與實績 → 聯絡按鈕（contracts §4）
      const order = await dialog
        .locator("[data-part]")
        .evaluateAll((els) => els.map((el) => el.getAttribute("data-part")))
      expect(order).toEqual(
        s.proofs?.length
          ? ["description", "details", "proofs", "cta"]
          : ["description", "details", "cta"],
      )
      await expect(dialog.getByTestId("service-details").getByRole("listitem")).toHaveText(
        s.details.map((d) => d.zh),
      )
      expect(context.pages().length).toBe(pagesBefore)
      await page.keyboard.press("Escape")
      await expect(dialog).toBeHidden()
    }
    const all = (await events()) as { event: string; props: Record<string, string> }[]
    expect(all.filter((e) => e.event === "service_open")).toEqual(
      services.map((s) => ({ event: "service_open", props: { source: "home", topic: s.id } })),
    )
    expect(all.filter((e) => e.event === "email_click" || e.event === "career_form_click")).toEqual(
      [],
    )
  })

  test("002-AC15 桌機置中；手機貼齊底部、高度不超過 85%，長內容可捲且按鈕一直在畫面內", async ({
    page,
  }, testInfo) => {
    if (testInfo.project.name === "mobile") {
      const dialog = await openServiceDialog(page, "speaking-hosting", "/")
      const box = (await dialog.boundingBox())!
      expect(Math.round(box.y + box.height)).toBe(667)
      expect(Math.round(box.width)).toBe(375)
      expect(box.height).toBeLessThanOrEqual(567)

      await page.goto("/__e2e/home/services-long")
      const long = page.getByTestId("service-dialog")
      await expect(long).toBeVisible()
      const longBox = (await long.boundingBox())!
      expect(longBox.height).toBeLessThanOrEqual(567)
      const body = long.getByTestId("service-body")
      const scrollable = await body.evaluate((el) => el.scrollHeight > el.clientHeight)
      expect(scrollable).toBe(true)
      await body.evaluate((el) => el.scrollTo(0, el.scrollHeight))
      await expect(long.getByTestId("service-cta")).toBeInViewport({ ratio: 1 })
    } else {
      await page.setViewportSize({ width: 1280, height: 800 })
      const dialog = await openServiceDialog(page, "speaking-hosting", "/")
      const box = (await dialog.boundingBox())!
      expect(Math.abs(box.x - (1280 - box.x - box.width))).toBeLessThanOrEqual(1)
      expect(Math.abs(box.y - (800 - box.y - box.height))).toBeLessThanOrEqual(1)
    }
  })

  test("002-AC16 Esc、關閉按鈕、點背景都會關閉，焦點回到卡片；開著時 Tab 不離開、背景不捲動", async ({
    page,
  }) => {
    const card = page.locator('button[data-service-id="web-development"]')
    const close = async (how: "esc" | "button" | "overlay") => {
      const dialog = await openServiceDialog(page, "web-development", "/")
      if (how === "esc") await page.keyboard.press("Escape")
      if (how === "button") await dialog.getByRole("button", { name: "關閉" }).click()
      if (how === "overlay") await page.mouse.click(5, 5)
      await expect(dialog).toBeHidden()
      await expect(card).toBeFocused()
    }
    await close("esc")
    await close("button")
    await close("overlay")

    // Safari 用滑鼠點按鈕時按鈕不會取得焦點：用 element.click()（不移動焦點）模擬，關閉後焦點仍回到卡片
    const first = await openServiceDialog(page, "web-development", "/")
    await page.keyboard.press("Escape")
    await expect(first).toBeHidden()
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await card.evaluate((el: HTMLElement) => el.click())
    const reopened = page.getByTestId("service-dialog")
    await expect(reopened).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(reopened).toBeHidden()
    await expect(card).toBeFocused()

    const dialog = await openServiceDialog(page, "web-development", "/")
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab")
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)
    }
    const before = await page.evaluate(() => window.scrollY)
    await page.mouse.move(5, 5)
    await page.mouse.wheel(0, 600)
    await page.waitForTimeout(200)
    expect(await page.evaluate(() => window.scrollY)).toBe(before)

    // 點聯絡按鈕後視窗維持開著（FR-15b）
    await collectTrack(page)
    await page.evaluate(() =>
      document.addEventListener("click", (e) => {
        if ((e.target as Element).closest("a")?.href.startsWith("mailto:")) e.preventDefault()
      }),
    )
    await dialog.getByTestId("service-cta").click()
    await expect(dialog).toBeVisible()
  })

  test("002-AC17 沒有 proofs 時沒有「經驗與實績」；proof 連結在新分頁開啟", async ({ page }) => {
    await page.goto("/__e2e/home/services-no-proofs")
    const empty = page.getByTestId("service-dialog")
    await expect(empty).toBeVisible()
    await expect(empty.getByText("經驗與實績")).toHaveCount(0)
    await expect(empty.getByTestId("service-proofs")).toHaveCount(0)

    const withLink = services.find((s) => s.proofs?.some((p) => p.url))!
    const dialog = await openServiceDialog(page, withLink.id, "/")
    const link = dialog.getByTestId("service-proofs").getByRole("link").first()
    await expect(link).toHaveAttribute("target", "_blank")
    await expect(link).toHaveAttribute("rel", /noopener/)
    await expect(link).toContainText("（在新分頁開啟）")
  })

  test("002-AC18 減少動態效果時視窗沒有動畫", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    const dialog = await openServiceDialog(page, "speaking-hosting", "/")
    const durations = await dialog.evaluate((el) => {
      const cs = getComputedStyle(el)
      return [cs.transitionDuration, cs.animationDuration]
    })
    // 全站減少動態規則會把時長壓成 0.01ms（tokens.css），視同沒有動畫
    for (const d of durations) expect(d.split(",").every((x) => parseFloat(x) < 0.001)).toBe(true)
  })
})

// ── 頁面結構 ──
test("002 頁面結構：單一 h1，區塊依序為自我介紹、最新文章、服務；沒有旅行足跡", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)
  const order = await page
    .locator("main section[aria-labelledby]")
    .evaluateAll((els) => els.map((el) => el.getAttribute("aria-labelledby")))
  expect(order).toEqual(["intro-title", "posts-title", "services-title"])
  // 旅行足跡只在 /travel，首頁沒有地圖
  await expect(page.locator('img[src^="/images/travel-map"]')).toHaveCount(0)
})
