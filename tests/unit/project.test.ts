import { describe, expect, it } from "vitest"
import { compareProjects, neighbors, pickFeatured } from "../../app/utils/project"

// specs/003-about/data-model.md「精選作品的挑選」；005 FR-1 的排序
const p = (title: string, order: number, period: string, featured = true) => ({
  title,
  order,
  period,
  featured,
})

describe("compareProjects", () => {
  it("Project.order 小的在前", () => {
    const list = [p("B", 2, "2024-01 – 至今"), p("A", 1, "2020-01 – 2021-01")]
    expect(list.sort(compareProjects).map((x) => x.title)).toEqual(["A", "B"])
  })

  it("order 相同時，Project.period 開始年月新的在前（005-AC5）", () => {
    const list = [p("C", 2, "2022-01 – 2023-06"), p("B", 2, "2024-03 – 至今")]
    expect(list.sort(compareProjects).map((x) => x.title)).toEqual(["B", "C"])
  })

  it("英文版的 present 也能解析", () => {
    const list = [p("C", 2, "2022-01 – 2023-06"), p("B", 2, "2024-03 – present")]
    expect(list.sort(compareProjects).map((x) => x.title)).toEqual(["B", "C"])
  })
})

describe("pickFeatured", () => {
  it("只取 Project.featured 為 true 的作品，最多 3 個（003-AC5）", () => {
    const list = [
      p("D", 5, "2020-01 – 2020-06"),
      p("X", 0, "2025-01 – 至今", false),
      p("C", 2, "2022-01 – 2023-06"),
      p("A", 1, "2021-01 – 2021-06"),
      p("B", 2, "2024-03 – 至今"),
    ]
    expect(pickFeatured(list).map((x) => x.title)).toEqual(["A", "B", "C"])
  })

  it("精選不足 3 個時有幾個顯示幾個；0 個時是空的（003-AC7）", () => {
    expect(pickFeatured([p("A", 1, "2021-01 – 至今"), p("B", 2, "2021-01 – 至今")])).toHaveLength(2)
    expect(pickFeatured([p("X", 1, "2021-01 – 至今", false)])).toEqual([])
    expect(pickFeatured([])).toEqual([])
  })

  it("不改動傳入的陣列", () => {
    const list = [p("B", 2, "2024-03 – 至今"), p("A", 1, "2021-01 – 2021-06")]
    pickFeatured(list)
    expect(list.map((x) => x.title)).toEqual(["B", "A"])
  })
})

// specs/005-projects/data-model.md「純函式」
describe("neighbors（005 FR-5、AC5）", () => {
  const list = [{ path: "/projects/a" }, { path: "/projects/b" }, { path: "/projects/c" }]
  it("中間的作品有上一個與下一個", () => {
    expect(neighbors(list, "/projects/b")).toEqual({ prev: list[0], next: list[2] })
  })
  it("第一個沒有上一個、最後一個沒有下一個", () => {
    expect(neighbors(list, "/projects/a")).toEqual({ prev: undefined, next: list[1] })
    expect(neighbors(list, "/projects/c")).toEqual({ prev: list[1], next: undefined })
  })
  it("找不到時兩個都沒有", () => {
    expect(neighbors(list, "/projects/x")).toEqual({ prev: undefined, next: undefined })
  })
})
