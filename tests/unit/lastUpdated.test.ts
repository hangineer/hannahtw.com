import { describe, expect, it } from "vitest"
import { formatLastUpdated, isoDay, latestUpdate } from "../../app/utils/lastUpdated"

// FR-8a、data-model.md「最後更新日期對照表」「頁面內容來源」
const map = {
  "data/resume.yml": "2026-12-01T10:00:00+08:00",
  "content/zh/about.md": "2026-11-15T09:00:00+08:00",
  "content/en/about.md": "2026-11-20T09:00:00+08:00",
  "data/now.yml": "2026-12-05T23:30:00+08:00",
}

describe("latestUpdate", () => {
  it("多個來源取最新", () => {
    expect(isoDay(latestUpdate(["data/resume.yml", "data/now.yml"], "zh", map)!)).toBe("2026-12-05")
  })

  it("依語系替換 {locale}", () => {
    expect(isoDay(latestUpdate(["content/{locale}/about.md"], "zh", map)!)).toBe("2026-11-15")
    expect(isoDay(latestUpdate(["content/{locale}/about.md"], "en", map)!)).toBe("2026-11-20")
  })

  it("來源以 / 結尾時，取該目錄底下所有檔案中最新的（002 首頁的 content/{locale}/blog/）", () => {
    const blog = {
      ...map,
      "content/zh/blog/a.md": "2026-12-08T10:00:00+08:00",
      "content/zh/blog/b.md": "2026-12-09T10:00:00+08:00",
      "content/zh/blogger.md": "2026-12-31T10:00:00+08:00",
    }
    expect(isoDay(latestUpdate(["content/{locale}/blog/"], "zh", blog)!)).toBe("2026-12-09")
    expect(latestUpdate(["content/{locale}/blog/"], "en", blog)).toBeNull()
  })

  it("沒有來源或查不到時回傳 null", () => {
    expect(latestUpdate(undefined, "zh", map)).toBeNull()
    expect(latestUpdate([], "zh", map)).toBeNull()
    expect(latestUpdate(["data/missing.yml"], "zh", map)).toBeNull()
  })

  it("以台北時間決定日期（UTC 已跨日時仍算當天）", () => {
    expect(isoDay(new Date("2026-12-05T23:30:00+08:00"))).toBe("2026-12-05")
  })
})

describe("formatLastUpdated", () => {
  const d = new Date("2026-12-11T12:00:00+08:00")
  it("中文：2026/12/11", () => expect(formatLastUpdated(d, "zh")).toBe("2026/12/11"))
  it("英文：Dec 11, 2026", () => expect(formatLastUpdated(d, "en")).toBe("Dec 11, 2026"))
  it("中文月日補零", () =>
    expect(formatLastUpdated(new Date("2026-01-05T12:00:00+08:00"), "zh")).toBe("2026/01/05"))
})
