import { describe, expect, it } from "vitest"
import { sortTalks } from "../../app/utils/about"

// specs/003-about/data-model.md「Talk 排序」
const L = (s: string) => ({ zh: s, en: s })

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
