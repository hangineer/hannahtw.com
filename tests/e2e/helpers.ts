// E2E 測試共用的小工具（002、003…）
import { readdirSync, readFileSync } from "node:fs"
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
