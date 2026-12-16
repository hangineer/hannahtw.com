import { describe, expect, it } from "vitest"
import { NAV_LINKS, navStateFor } from "../../app/utils/navState"

// data-model.md「導覽連結」：page = 就是這一頁；section = 在這個區塊的內頁；null = 其他
const states = (path: string) =>
  Object.fromEntries(NAV_LINKS.map((l) => [l.key, navStateFor(path, l.path)]))

describe("navStateFor", () => {
  it("首頁不標示任何連結", () => {
    const none = { about: null, blog: null, projects: null, resume: null, travel: null }
    expect(states("/")).toEqual(none)
    expect(states("/en")).toEqual(none)
  })

  it("列表頁本身為 page", () => {
    expect(states("/blog").blog).toBe("page")
    expect(states("/en/blog").blog).toBe("page")
    expect(states("/resume").resume).toBe("page")
    expect(states("/travel").travel).toBe("page")
    expect(states("/en/travel").travel).toBe("page")
  })

  it("內頁與分頁為 section", () => {
    expect(states("/blog/sample").blog).toBe("section")
    expect(states("/blog/page/2").blog).toBe("section")
    expect(states("/en/projects/x").projects).toBe("section")
  })

  it("其他連結不受影響", () => {
    expect(states("/blog/sample")).toMatchObject({ about: null, projects: null, resume: null })
  })

  it("不會把前綴相同的路徑誤判成同一區塊", () => {
    expect(navStateFor("/blogroll", "/blog")).toBeNull()
  })

  it("忽略結尾斜線", () => {
    expect(navStateFor("/blog/", "/blog")).toBe("page")
  })

  it("連結順序固定為關於我、文章、作品、經歷、旅行足跡", () => {
    expect(NAV_LINKS.map((l) => l.key)).toEqual(["about", "blog", "projects", "resume", "travel"])
  })
})
