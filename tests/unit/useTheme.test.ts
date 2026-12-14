import { describe, expect, it } from "vitest"
import { THEME_KEY, readTheme, toggleTheme } from "../../app/utils/theme"

// data-model.md「主題偏好」：鍵 hannahtw:theme，值 dark | light，預設 dark
function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial }
  return {
    data,
    getItem: (k: string) => (k in data ? data[k]! : null),
    setItem: (k: string, v: string) => {
      data[k] = v
    },
  }
}

describe("theme", () => {
  it("鍵名為 hannahtw:theme", () => expect(THEME_KEY).toBe("hannahtw:theme"))

  it("沒有值時為 dark，且不寫入", () => {
    const s = fakeStorage()
    expect(readTheme(s)).toBe("dark")
    expect(s.data).toEqual({})
  })

  it("讀到 light", () => expect(readTheme(fakeStorage({ [THEME_KEY]: "light" }))).toBe("light"))

  it("非法值視為 dark 並覆寫", () => {
    const s = fakeStorage({ [THEME_KEY]: "purple" })
    expect(readTheme(s)).toBe("dark")
    expect(s.data[THEME_KEY]).toBe("dark")
  })

  it("toggle 切換並寫入", () => {
    const s = fakeStorage()
    expect(toggleTheme("dark", s)).toBe("light")
    expect(s.data[THEME_KEY]).toBe("light")
    expect(toggleTheme("light", s)).toBe("dark")
    expect(s.data[THEME_KEY]).toBe("dark")
  })

  it("storage 無法使用時（例如隱私模式）安靜地用預設值", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked")
      },
      setItem: () => {
        throw new Error("blocked")
      },
    }
    expect(readTheme(broken)).toBe("dark")
    expect(toggleTheme("dark", broken)).toBe("light")
  })
})
