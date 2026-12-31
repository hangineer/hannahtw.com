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

    // 依序經過：跳到主要內容、Logo、四個導覽連結（001 FR-2）、語系切換、主題切換，最後到頁尾
    expect(visited[0]).toBe("跳到主要內容")
    expect(visited[1]).toBe("Hannah Wang")
    expect(visited.slice(2, 6)).toEqual(["關於我", "文章", "作品", "旅行足跡"])
    expect(visited[6]).toContain("切換到 English")
    expect(visited[7]).toMatch(/切換到(淺|深)色/)
    // 頁尾 Email 是 icon，名稱在 aria-label：「寫信給我（hanforwork896@gmail.com）」
    expect(visited.some((l) => l.includes("hanforwork896@gmail.com"))).toBe(true)
  })
}

// specs/003-about T124：經歷頁刪掉後（原 006-AC4），關於我要能只用鍵盤從頂端走到頁尾
test("003 只用鍵盤走過 /about：焦點依區塊順序前進、不倒退，每個都有可見外框", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "桌機版導覽列較完整，用桌機測")

  await page.goto("/about")
  const sections: number[] = []
  let reachedFooter = false
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press("Tab")
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      const style = getComputedStyle(el)
      return {
        label: (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 40),
        inMain: !!el.closest("main"),
        inFooter: !!el.closest("footer"),
        // 焦點在 main 的第幾個區塊（同一區塊內的卡片網格是左到右，位置可能往上，所以用區塊判斷）
        section: [...document.querySelectorAll("main section")].findIndex((s) => s.contains(el)),
        outlineStyle: style.outlineStyle,
      }
    })
    if (!info) break
    expect.soft(info.outlineStyle, `${info.label} 的 outline-style`).not.toBe("none")
    if (info.inMain) sections.push(info.section)
    if (info.inFooter) {
      reachedFooter = true
      break
    }
  }
  expect(reachedFooter).toBe(true)
  expect(sections.length).toBeGreaterThan(5)
  sections.forEach((s, i) => {
    if (i > 0) expect(s, `第 ${i} 個焦點的區塊`).toBeGreaterThanOrEqual(sections[i - 1]!)
  })
})
