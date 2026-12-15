import { describe, expect, it } from "vitest"
import { sortTalks, sortWriting } from "../../app/utils/about"

// specs/003-about/data-model.md「Writing 排序」「Talk 排序」
const L = (s: string) => ({ zh: s, en: s })

describe("sortWriting", () => {
  const w = (year: number, title: string) => ({ year, title: L(title), url: "https://x" })

  it("WritingItem.year 新的在前（003-AC9）", () => {
    const list = [w(2025, "B"), w(2026, "A"), w(2024, "C")]
    expect(sortWriting(list).map((x) => x.title.zh)).toEqual(["A", "B", "C"])
  })

  it("同一年維持檔案順序，而且不修改原陣列", () => {
    const list = [w(2025, "first"), w(2026, "new"), w(2025, "second")]
    expect(sortWriting(list).map((x) => x.title.zh)).toEqual(["new", "first", "second"])
    expect(list.map((x) => x.title.zh)).toEqual(["first", "new", "second"])
  })
})

describe("sortTalks", () => {
  const t = (date: string, title: string) => ({ date, event: L("e"), title: L(title) })

  it("Talk.date 新的在前（003-AC10）", () => {
    const list = [t("2025-12-11", "old"), t("2026-06-29", "new")]
    expect(sortTalks(list).map((x) => x.title.zh)).toEqual(["new", "old"])
  })

  it("同一天維持檔案順序，而且不修改原陣列", () => {
    const list = [t("2026-01-01", "a"), t("2026-03-01", "b"), t("2026-01-01", "c")]
    expect(sortTalks(list).map((x) => x.title.zh)).toEqual(["b", "a", "c"])
    expect(list.map((x) => x.title.zh)).toEqual(["a", "b", "c"])
  })
})
