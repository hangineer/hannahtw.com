// E2E 測試共用的小工具（002、003…）
import { readdirSync, readFileSync } from "node:fs"
import { gunzipSync } from "node:zlib"
import { expect, type Page } from "@playwright/test"
import { parse } from "yaml"

/** 讀 YAML 檔（data/*.yml、測試資料） */
export const readYaml = <T>(path: string) => parse(readFileSync(path, "utf8")) as T

/** 讀 Markdown 檔的 front matter */
export const readFrontMatter = <T>(path: string) =>
  parse(readFileSync(path, "utf8").split("---")[1]!) as T

export type FixturePost = {
  title: string
  date: string
  tags: string[]
  draft?: boolean
  external?: string
}

/** tests/fixtures/content 裡某語系的已發布文章，由新到舊 */
export function fixturePosts(lang: "zh" | "en"): FixturePost[] {
  const dir = `tests/fixtures/content/${lang}/blog`
  return readdirSync(dir)
    .map((f) => readFrontMatter<Omit<FixturePost, "date"> & { date: string | Date }>(`${dir}/${f}`))
    .map((p) => ({
      ...p,
      date: (p.date instanceof Date ? p.date.toISOString() : p.date).slice(0, 10),
    }))
    .filter((p) => !p.draft)
    .sort((a, b) => b.date.localeCompare(a.date))
}

/** 記錄頁面送出的分析事件，讓測試檢查事件名稱與內容；也擋掉 mailto，避免真的開郵件程式 */
export async function collectTrack(page: Page) {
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

/**
 * 點服務卡片，等服務視窗出現、開啟動畫播完後回傳視窗（specs/002-home tasks T076）。
 * 有給 url 時先開頁（gotoHydrated）；沒給就在目前頁面點，事件紀錄才不會因為重新開頁被清掉。
 * 服務區塊是 hydrate-on-visible（research R11）：先把卡片捲進畫面讓它開始 hydrate，
 * hydrate 完成前的點擊不會被重送，所以視窗沒出現就再點一次。
 */
export async function openServiceDialog(page: Page, id: string, url?: string) {
  if (url) await gotoHydrated(page, url)
  const card = page.locator(`[data-service-id="${id}"]`)
  const dialog = page.getByTestId("service-dialog")
  await card.scrollIntoViewIfNeeded()
  await expect(async () => {
    if (!(await dialog.isVisible())) await card.click()
    await expect(dialog).toBeVisible({ timeout: 1000 })
  }).toPass()
  await expect(dialog).toHaveAttribute("data-service-id", id)
  await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  return dialog
}

/**
 * 開頁並等 Vue hydration 完成（點擊事件的 track() 要 hydration 後才會掛上）。
 * <html data-hydrated="true"> 由測試專用的 plugin（app/e2e/hydrated.client.ts）加上。
 */
export async function gotoHydrated(page: Page, url: string) {
  await page.goto(url)
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true")
}

type NowLike = { type: "reading" | "travel" | "learning"; text: { zh: string; en: string } }
const locales = {
  zh: JSON.parse(readFileSync("locales/zh-TW.json", "utf8")),
  en: JSON.parse(readFileSync("locales/en.json", "utf8")),
}

/** 近況一行的文字，文案直接讀 locales/*.json 的 now.*（改文案不用改測試） */
export const nowText = (item: NowLike, lang: "zh" | "en" = "zh") =>
  (locales[lang].now[item.type] as string).replace("{text}", item.text[lang])

/** 首次造訪：沒有任何儲存（覆寫 playwright.config.ts 預設的「已拒絕」）。用法：test.use({ storageState: FIRST_VISIT }) */
export const FIRST_VISIT = { cookies: [], origins: [] }

/** 開頁前寫入同意狀態（008） */
export async function presetConsent(page: Page, state: "granted" | "denied") {
  await page.addInitScript((s) => localStorage.setItem("hannahtw:consent", s), state)
}

export type PostHogEvent = { event: string; properties: Record<string, unknown> }

/**
 * 攔截送到 PostHog 的請求（E2E 建置的 api_host，008 research R7），回 200。
 * 回傳兩個函式：events() 取得解開後的事件，bodies() 取得原始請求內容（檢查 Email 用）。
 */
export async function mockPostHog(page: Page) {
  // PostHog 會丟掉看起來像機器人的事件：User-Agent 或 userAgentData 含 HeadlessChrome、
  // navigator.webdriver 為 true。只在測試裡改掉，正式設定不變。
  await page.addInitScript(() => {
    const ua = navigator.userAgent.replace("HeadlessChrome", "Chrome")
    Object.defineProperty(Navigator.prototype, "userAgent", { get: () => ua })
    Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined })
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false })
  })
  const bodies: string[] = []
  const events: PostHogEvent[] = []
  await page.route("https://e2e-posthog.invalid/**", async (route) => {
    const req = route.request()
    const raw = req.postDataBuffer()
    if (raw) {
      const text = decodePostHogBody(raw, req.url())
      bodies.push(text)
      try {
        const data = JSON.parse(text)
        const list = Array.isArray(data) ? data : data.batch ? data.batch : [data]
        for (const e of list) if (e?.event) events.push(e as PostHogEvent)
      } catch {
        // 不是事件（例如設定請求），忽略
      }
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" })
  })
  return { events: () => events, bodies: () => bodies }
}

/** PostHog 的請求可能是 gzip 或 base64（依 compression 參數），統一解成文字 */
function decodePostHogBody(raw: Buffer, url: string): string {
  if (raw[0] === 0x1f && raw[1] === 0x8b) return gunzipSync(raw).toString("utf8")
  const text = raw.toString("utf8")
  if (/compression=base64/.test(url) || text.startsWith("data=")) {
    const b64 = decodeURIComponent(text.replace(/^data=/, ""))
    return Buffer.from(b64, "base64").toString("utf8")
  }
  return text
}
