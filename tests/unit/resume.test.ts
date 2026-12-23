import { describe, expect, it } from "vitest"
import {
  formatVolunteerYears,
  formatYearMonth,
  sortCertifications,
  sortVolunteer,
  sortWork,
} from "../../app/utils/resume"

// specs/006-resume/research.md R3、data-model.md：WorkItem、CertificationItem、VolunteerItem 的排序與顯示
const L = (s: string) => ({ zh: s, en: s })

describe("formatYearMonth", () => {
  it("中文 2023/04、英文 Apr 2023（006 FR-3）", () => {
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

  it("WorkItem.start 新的在前（006-AC1）", () => {
    const list = [w("mid", "2020-07", "2023-03"), w("new", "2023-04"), w("old", "2018-01", "2020-06")]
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

  it("CertificationItem.date 新的在前（006 FR-5）", () => {
    const list = [c("old", "2022-05"), c("new", "2024-11"), c("mid", "2023-01")]
    expect(sortCertifications(list).map((x) => x.name.zh)).toEqual(["new", "mid", "old"])
  })
})

describe("sortVolunteer", () => {
  const v = (name: string, years: number[]) => ({ name: L(name), role: L("r"), years })

  it("依 VolunteerItem.years 裡最大的年份新到舊（006 FR-5a）", () => {
    const list = [v("old", [2021]), v("new", [2023, 2025]), v("mid", [2024, 2022])]
    expect(sortVolunteer(list).map((x) => x.name.zh)).toEqual(["new", "mid", "old"])
  })
})

describe("formatVolunteerYears", () => {
  it("由大到小，中文用「、」、英文用「, 」（006 FR-5a）", () => {
    expect(formatVolunteerYears([2023, 2024], "zh")).toBe("2024、2023")
    expect(formatVolunteerYears([2023, 2024], "en")).toBe("2024, 2023")
    expect(formatVolunteerYears([2025], "zh")).toBe("2025")
  })
})
