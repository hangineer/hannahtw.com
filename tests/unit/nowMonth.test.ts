import { describe, expect, it } from "vitest"
import { formatNowMonth } from "../../app/utils/now"

// specs/003-about/data-model.md「月份格式」；research R3
describe("formatNowMonth", () => {
  it("中文：2026 年 12 月（年月之間有空格）", () => {
    expect(formatNowMonth("2026-12-01", "zh-TW")).toEqual({
      text: "2026 年 12 月",
      datetime: "2026-12",
    })
  })

  it("英文：Dec 2026", () => {
    expect(formatNowMonth("2026-12-01", "en")).toEqual({ text: "Dec 2026", datetime: "2026-12" })
  })

  it("月份不補 0，datetime 補 0", () => {
    expect(formatNowMonth("2026-09-15", "zh-TW")).toEqual({
      text: "2026 年 9 月",
      datetime: "2026-09",
    })
  })

  it("一律以 UTC 解讀：月初在美洲時區也不會變成上個月", () => {
    // YAML 的日期讀進來是 UTC 午夜；用本地時區會在 UTC-8 變成 2025-12-31
    const date = new Date(Date.UTC(2026, 0, 1))
    expect(formatNowMonth(date, "zh-TW").text).toBe("2026 年 1 月")
    expect(formatNowMonth(date, "en").text).toBe("Jan 2026")
    expect(formatNowMonth("2026-01-01", "en").datetime).toBe("2026-01")
  })
})
