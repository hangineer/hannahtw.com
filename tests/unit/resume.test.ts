import { describe, expect, it } from "vitest"
import {
  formatVolunteerYears,
  formatYearMonth,
  sortCertifications,
  sortVolunteer,
  sortWork,
} from "../../app/utils/resume"

// specs/003-about/data-model.md：WorkItem、CertificationItem、VolunteerItem 的排序與顯示
const L = (s: string) => ({ zh: s, en: s })

describe("formatYearMonth", () => {
  it("中文 2023/04、英文 Apr 2023（003 FR-2）", () => {
    expect(formatYearMonth("2023-04", "zh")).toBe("2023/04")
    expect(formatYearMonth("2023-04", "en")).toBe("Apr 2023")
    expect(formatYearMonth("2020-12", "en")).toBe("Dec 2020")
  })
})

describe("sortWork", () => {
  const w = (role: string, start: string, end?: string) => ({
    company: L("c"),
    role: L(role),
    start,
    ...(end ? { end } : {}),
    highlights: [L("a"), L("b")],
  })

  it("WorkItem.start 新的在前（003-AC3）", () => {
    const list = [
      w("mid", "2020-07", "2023-03"),
      w("new", "2023-04"),
      w("old", "2018-01", "2020-06"),
    ]
    expect(sortWork(list).map((x) => x.role.zh)).toEqual(["new", "mid", "old"])
  })

  it("start 相同時，沒有 end（目前在職）的在前；不修改原陣列", () => {
    const list = [w("ended", "2023-04", "2024-01"), w("current", "2023-04")]
    expect(sortWork(list).map((x) => x.role.zh)).toEqual(["current", "ended"])
    expect(list.map((x) => x.role.zh)).toEqual(["ended", "current"])
  })
})

describe("sortCertifications", () => {
  const c = (name: string, date: string) => ({ name: L(name), issuer: L("i"), date })

  it("CertificationItem.date 新的在前（003 FR-7a）", () => {
    const list = [c("old", "2022-05"), c("new", "2024-11"), c("mid", "2023-01")]
    expect(sortCertifications(list).map((x) => x.name.zh)).toEqual(["new", "mid", "old"])
  })
})

describe("sortVolunteer", () => {
  const v = (name: string, years: number[]) => ({ name: L(name), role: L("r"), years })

  it("依 VolunteerItem.years 裡最大的年份新到舊（003 FR-7）", () => {
    const list = [v("old", [2021]), v("new", [2023, 2025]), v("mid", [2024, 2022])]
    expect(sortVolunteer(list).map((x) => x.name.zh)).toEqual(["new", "mid", "old"])
  })
})

describe("formatVolunteerYears", () => {
  // 003 data-model「年份顯示」、003-AC15：連續年份合併成區間，各段由新到舊
  it("連續年份合併成「最小–最大」，各段由新到舊，中文用「、」、英文用「, 」", () => {
    expect(formatVolunteerYears([2021, 2023, 2024, 2025], "zh")).toBe("2023–2025、2021")
    expect(formatVolunteerYears([2021, 2023, 2024, 2025], "en")).toBe("2023–2025, 2021")
    expect(formatVolunteerYears([2025, 2021, 2024, 2023], "zh")).toBe("2023–2025、2021")
  })

  it("只有 1 年寫年份；2 年連續也合併", () => {
    expect(formatVolunteerYears([2024], "zh")).toBe("2024")
    expect(formatVolunteerYears([2025, 2024], "zh")).toBe("2024–2025")
    expect(formatVolunteerYears([2020, 2022], "en")).toBe("2022, 2020")
  })
})
