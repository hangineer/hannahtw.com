import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { gzipSync } from "node:zlib"
import { expect, test, type BrowserContext, type Page } from "@playwright/test"
import { collectTrack, FIRST_VISIT, gotoHydrated, mockPostHog, presetConsent } from "./helpers"

// specs/008-privacy-analytics：spec.md 的驗收標準、contracts/ui-contract.md

// spec FR-1：五個項目各是一個 H2
const PRIVACY_H2 = {
  zh: ["蒐集哪些資料", "用途", "保存期間與刪除", "分析工具與 Cookie", "聯絡方式"],
  en: [
    "Information Collected",
    "How It's Used",
    "Retention and Deletion",
    "Analytics and Cookies",
    "Contact",
  ],
}

test.describe("隱私權聲明", () => {
  test("008-AC1 頁尾有隱私權聲明連結；聲明頁中英文都有五個 H2", async ({ page }) => {
    await gotoHydrated(page, "/")
    await page.getByRole("contentinfo").getByRole("link", { name: "隱私權聲明" }).click()
    await expect(page).toHaveURL(/\/privacy\/?$/)

    for (const [lang, url, title] of [
      ["zh", "/privacy", "隱私權聲明 · Hannah Wang"],
      ["en", "/en/privacy", "Privacy · Hannah Wang"],
    ] as const) {
      await gotoHydrated(page, url)
      await expect(page).toHaveTitle(title)
      const h2 = await page.getByRole("main").getByRole("heading", { level: 2 }).allTextContents()
      expect(h2.map((t) => t.trim()).sort()).toEqual([...PRIVACY_H2[lang]].sort())
      // contracts §6：最後更新日期
      await expect(page.getByRole("main").locator("time[datetime]")).toHaveAttribute(
        "datetime",
        /^\d{4}-\d{2}-\d{2}$/,
      )
    }
  })
})

const banner = (page: import("@playwright/test").Page, name = "Cookie 同意") =>
  page.getByRole("region", { name })

test.describe("Cookie 同意橫幅", () => {
  test.use({ storageState: FIRST_VISIT })

  test("008-AC2 首次造訪出現橫幅；404 與隱私權聲明頁也出現", async ({ page }) => {
    for (const url of ["/", "/privacy", "/no-such-page"]) {
      await page.goto(url)
      await expect(banner(page)).toBeVisible()
      await expect(banner(page).getByRole("link", { name: "隱私權聲明" })).toBeVisible()
    }
  })

  test("008-AC3 選擇後重新整理，橫幅不再出現", async ({ page }) => {
    await gotoHydrated(page, "/")
    await banner(page).getByRole("button", { name: "拒絕" }).click()
    await expect(banner(page)).toBeHidden()
    await gotoHydrated(page, "/")
    await expect(banner(page)).toBeHidden()
  })

  test("008-AC3 已選擇的訪客在載入過程中也不會看到橫幅（FR-5）", async ({ page }) => {
    await presetConsent(page, "granted")
    await page.addInitScript(() => {
      const w = window as unknown as { __bannerSeen: boolean }
      w.__bannerSeen = false
      // 橫幅一律在 HTML 裡，顯示由 <html data-consent-banner="show"> 控制（research R8）
      new MutationObserver(() => {
        if (document.documentElement.getAttribute("data-consent-banner") === "show")
          w.__bannerSeen = true
      }).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-consent-banner"],
      })
    })
    await gotoHydrated(page, "/")
    await page.waitForTimeout(300)
    expect(
      await page.evaluate(() => (window as unknown as { __bannerSeen: boolean }).__bannerSeen),
    ).toBe(false)
  })

  test("008-AC5 頁尾「Cookie 設定」重新打開並可改選擇；撤回時刪除語系 Cookie", async ({
    page,
    context,
  }, testInfo) => {
    // 手機版的語系選單在漢堡選單裡；同意與 Cookie 的行為和視窗大小無關（同 007-i18n.spec）
    test.skip(testInfo.project.name === "mobile", "只跑 desktop")
    await presetConsent(page, "granted")
    await gotoHydrated(page, "/")
    await expect(banner(page)).toBeHidden()
    await page.getByRole("button", { name: "切換語系" }).click()
    await page.getByRole("menuitem", { name: "English" }).click()
    await expect(page).toHaveURL(/\/en$/)
    await expect
      .poll(async () => (await context.cookies()).map((c) => c.name))
      .toContain("hannahtw_lang")

    await page.getByRole("button", { name: "Cookie settings" }).click()
    await banner(page, "Cookie consent").getByRole("button", { name: "Decline" }).click()
    await expect(banner(page, "Cookie consent")).toBeHidden()
    await expect
      .poll(async () => (await context.cookies()).map((c) => c.name))
      .not.toContain("hannahtw_lang")
  })

  test("008-AC6 只用鍵盤可完成接受或拒絕；焦點規則（FR-7）", async ({ page }) => {
    await gotoHydrated(page, "/")
    await expect(banner(page)).toBeVisible()
    // 首次造訪不搶焦點
    expect(await banner(page).evaluate((el) => el.contains(document.activeElement))).toBe(false)

    await page.keyboard.press("Shift+Tab")
    await expect(banner(page).getByRole("button", { name: "接受" })).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await expect(banner(page).getByRole("button", { name: "拒絕" })).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(banner(page).getByRole("button", { name: "接受" })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(banner(page)).toBeHidden()

    // 從頁尾打開：焦點移到「接受」；選擇後回到「Cookie 設定」
    const settings = page.getByRole("button", { name: "Cookie 設定" })
    await settings.focus()
    await page.keyboard.press("Enter")
    await expect(banner(page).getByRole("button", { name: "接受" })).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await expect(banner(page).getByRole("button", { name: "拒絕" })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(banner(page)).toBeHidden()
    await expect(settings).toBeFocused()
    expect(await page.evaluate(() => localStorage.getItem("hannahtw:consent"))).toBe("denied")
  })

  test("008-AC9 列印時橫幅不出現", async ({ page }) => {
    await gotoHydrated(page, "/")
    await expect(banner(page)).toBeVisible()
    await page.emulateMedia({ media: "print" })
    await expect(banner(page)).toBeHidden()
  })

  test("008-AC10 開啟 GPC 時視同拒絕，仍可從頁尾手動接受（FR-7b）", async ({ page, context }) => {
    await page.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }),
    )
    await gotoHydrated(page, "/")
    await page.waitForTimeout(300)
    await expect(banner(page)).toBeHidden()
    expect(await context.cookies()).toEqual([])
    expect(await page.evaluate(() => localStorage.getItem("hannahtw:consent"))).toBeNull()

    await page.getByRole("button", { name: "Cookie 設定" }).click()
    await banner(page).getByRole("button", { name: "接受" }).click()
    expect(await page.evaluate(() => localStorage.getItem("hannahtw:consent"))).toBe("granted")
  })

  test("FR-3 橫幅顯示時，捲到最底頁尾不被蓋住", async ({ page }) => {
    await gotoHydrated(page, "/")
    await expect(banner(page)).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const settings = await page.getByRole("button", { name: "Cookie 設定" }).boundingBox()
    const bar = await banner(page).boundingBox()
    expect(settings!.y + settings!.height).toBeLessThanOrEqual(bar!.y)
  })

  test("FR-3 窄螢幕加上字體放大、橫幅變高時，頁尾仍不被蓋住", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await gotoHydrated(page, "/en/about")
    await page.addStyleTag({ content: "html { font-size: 200% }" })
    const bar = banner(page, "Cookie consent")
    await expect(bar).toBeVisible()
    // 估計值是 12rem；橫幅要比它高，這個測試才有意義
    await expect
      .poll(async () => (await bar.boundingBox())!.height)
      .toBeGreaterThan(12 * 32)
    await expect
      .poll(async () => {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        const footer = (await page.getByRole("contentinfo").boundingBox())!
        const top = (await bar.boundingBox())!.y
        return footer.y + footer.height - top
      })
      .toBeLessThanOrEqual(1)
  })
})

const footerEmail = (page: Page) => page.getByRole("contentinfo").locator('a[href^="mailto:"]')
const phCookies = async (context: BrowserContext) =>
  (await context.cookies()).map((c) => c.name).filter((n) => /^(__)?ph_/.test(n))
const phSessionKeys = (page: Page) =>
  page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith("ph_")))
const EMAIL = /[\w.%+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/i

test.describe("US3 分析", () => {
  test.use({ storageState: FIRST_VISIT })

  test("008-AC5 撤回同意時刪除 PostHog 的 Cookie 與 sessionStorage，之後回到無 Cookie 模式（FR-9）", async ({
    page,
    context,
  }) => {
    const ph = await mockPostHog(page)
    await collectTrack(page)
    await gotoHydrated(page, "/")
    await banner(page).getByRole("button", { name: "接受" }).click()
    await expect.poll(() => phCookies(context)).toContain("ph_phc_e2e_posthog")

    await page.getByRole("button", { name: "Cookie 設定" }).click()
    await banner(page).getByRole("button", { name: "拒絕" }).click()
    await expect.poll(() => phCookies(context)).toEqual([])
    expect(await phSessionKeys(page)).toEqual([])

    const before = ph.events().length
    await footerEmail(page).click()
    await expect
      .poll(() =>
        ph
          .events()
          .slice(before)
          .map((e) => e.event),
      )
      .toContain("email_click")
    const after = ph
      .events()
      .slice(before)
      .find((e) => e.event === "email_click")!
    expect(after.properties.$cookieless_mode).toBe(true)
    expect(await phCookies(context)).toEqual([])
  })

  test("008-AC7 點頁尾 Email 送出 email_click（source: footer）", async ({ page }) => {
    const ph = await mockPostHog(page)
    await collectTrack(page)
    await gotoHydrated(page, "/")
    await footerEmail(page).click()
    await expect
      .poll(() =>
        ph
          .events()
          .filter((e) => e.event === "email_click")
          .map((e) => e.properties.source),
      )
      .toEqual(["footer"])
  })

  test("008-AC8 未選擇時用無 Cookie 模式，瀏覽器沒有留下任何 PostHog 資料", async ({
    page,
    context,
  }) => {
    const ph = await mockPostHog(page)
    await collectTrack(page)
    await gotoHydrated(page, "/")
    // 站內換頁（SPA）；用頁尾連結，手機版也看得到
    await page.getByRole("contentinfo").getByRole("link", { name: "隱私權聲明" }).click()
    await expect(page).toHaveURL(/\/privacy\/?$/)
    await footerEmail(page).click()
    await expect
      .poll(() => ph.events().map((e) => e.event))
      .toEqual(expect.arrayContaining(["$pageview", "$pageview", "email_click"]))
    const pageviews = ph.events().filter((e) => e.event === "$pageview")
    expect(pageviews.length).toBeGreaterThanOrEqual(2)
    for (const e of ph.events()) expect(e.properties.$cookieless_mode).toBe(true)

    expect(await context.cookies()).toEqual([])
    expect(
      await page.evaluate(() => Object.keys(localStorage).filter((k) => /ph_|posthog/i.test(k))),
    ).toEqual([])
    // FR-7a：sessionStorage 只可有 Nuxt 路由的捲動位置
    const sessionKeys = await page.evaluate(() => Object.keys(sessionStorage))
    expect(sessionKeys.filter((k) => k !== "vue-router:scroll")).toEqual([])
  })

  test("008-AC11 按「接受」後寫入 PostHog Cookie，之後的事件不再是無 Cookie 模式", async ({
    page,
    context,
  }) => {
    const ph = await mockPostHog(page)
    await collectTrack(page)
    await gotoHydrated(page, "/")
    await banner(page).getByRole("button", { name: "接受" }).click()
    await expect.poll(() => phCookies(context)).toContain("ph_phc_e2e_posthog")
    const before = ph.events().length
    await footerEmail(page).click()
    await expect
      .poll(() =>
        ph
          .events()
          .slice(before)
          .map((e) => e.event),
      )
      .toContain("email_click")
    // 接受前排隊的事件可能晚一點才送出，只看接受後才發生的點擊
    const click = ph
      .events()
      .slice(before)
      .find((e) => e.event === "email_click")!
    expect(click.properties.$cookieless_mode).toBeUndefined()
  })

  test("008-AC12 送出的內容都不含 Email", async ({ page }) => {
    const ph = await mockPostHog(page)
    await collectTrack(page)
    await gotoHydrated(page, "/")
    await footerEmail(page).click()
    await expect.poll(() => ph.events().filter((e) => e.event === "email_click").length).toBe(1)
    // 自動擷取點擊要等 PostHog 載入後才有：等到 /about 的 $pageview 送出再點
    await gotoHydrated(page, "/about")
    await expect
      .poll(() =>
        ph
          .events()
          .some(
            (e) => e.event === "$pageview" && /\/about/.test(String(e.properties.$current_url)),
          ),
      )
      .toBe(true)
    await page.getByRole("main").getByRole("link", { name: "Email" }).click()
    await expect.poll(() => ph.events().filter((e) => e.event === "email_click").length).toBe(2)
    await expect.poll(() => ph.events().some((e) => e.event === "$autocapture")).toBe(true)
    for (const body of ph.bodies()) expect(body).not.toMatch(EMAIL)
  })

  test("FR-10a PostHog 請求失敗時網站照常運作", async ({ page }) => {
    const errors: string[] = []
    page.on("pageerror", (e) => errors.push(e.message))
    await page.route("https://e2e-posthog.invalid/**", (route) => route.abort())
    const events = await collectTrack(page)
    await gotoHydrated(page, "/")
    await footerEmail(page).click()
    expect(await events()).toContainEqual({ event: "email_click", props: { source: "footer" } })
    expect(errors).toEqual([])
  })
})

test.describe("憲章 III：分析程式另計上限", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 768, "建置輸出與視窗大小無關")

  test("憲章 III：PostHog 的程式 ≤ 80 KB（gzip）", () => {
    const dir = ".output/public/_nuxt"
    const chunks = readdirSync(dir)
      .filter((f) => f.endsWith(".js"))
      .map((f) => readFileSync(join(dir, f)))
      .filter((buf) => buf.includes("__ph_opt_in_out_"))
    expect(chunks).toHaveLength(1)
    expect(gzipSync(chunks[0]!).length).toBeLessThanOrEqual(80 * 1024)
  })
})
