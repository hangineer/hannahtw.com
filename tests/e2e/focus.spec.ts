import { expect, test } from "@playwright/test"

// 憲章 II：全站可只用鍵盤操作，且有可見的焦點樣式
for (const theme of ["dark", "light"] as const) {
  test(`focus ${theme}：Tab 走過的每個元素都有可見外框`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "桌機版導覽列較完整，用桌機測")

    await page.addInitScript((t) => localStorage.setItem("hannahtw:theme", t), theme)
    await page.goto("/")

    const visited: string[] = []
    // 002 首頁加了泡泡、文章、服務卡片等可聚焦元素，走到頁尾需要比較多次 Tab
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press("Tab")
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el || el === document.body) return null
        const style = getComputedStyle(el)
        return {
          label: (el.getAttribute("aria-label") || el.textContent || el.tagName)
            .trim()
            .slice(0, 40),
          outlineStyle: style.outlineStyle,
          outlineWidth: parseFloat(style.outlineWidth),
        }
      })
      if (!info) break
      visited.push(info.label)
      expect.soft(info.outlineStyle, `${info.label} 的 outline-style`).not.toBe("none")
      expect.soft(info.outlineWidth, `${info.label} 的 outline-width`).toBeGreaterThan(0)
    }

    // 依序經過：跳到主要內容、Logo、五個導覽連結（001 FR-2）、語系切換、主題切換，最後到頁尾
    expect(visited[0]).toBe("跳到主要內容")
    expect(visited[1]).toBe("Hannah Wang")
    expect(visited.slice(2, 7)).toEqual(["關於我", "文章", "作品", "經歷", "旅行足跡"])
    expect(visited[7]).toBe("中，切換語系")
    expect(visited[8]).toMatch(/切換到(淺|深)色/)
    expect(visited).toContain("hanforwork896@gmail.com")
  })
}
