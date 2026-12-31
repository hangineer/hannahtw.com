import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

// 列印一律用淺色（原 006 FR-6，003 research R17 保留為全站列印規則）。tokens.css 的 @media print 區塊必須和 [data-theme="light"] 完全相同，
// 這裡比對兩邊的變數，避免只改了其中一邊。
const css = readFileSync("assets/css/tokens.css", "utf8")

/** 取出一段 CSS 裡的「--變數: 值」，去掉註解 */
function declarations(block: string): Record<string, string> {
  const clean = block.replace(/\/\*[\s\S]*?\*\//g, "")
  return Object.fromEntries(
    [...clean.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2]!.trim()]),
  )
}

/** 從 marker 後的第一個 { 開始，找到對應的 }，回傳中間的內容 */
function blockAfter(marker: string): string {
  const begin = css.indexOf("{", css.indexOf(marker))
  let depth = 0
  for (let i = begin; i < css.length; i++) {
    if (css[i] === "{") depth++
    if (css[i] === "}" && --depth === 0) return css.slice(begin + 1, i)
  }
  throw new Error(`找不到 ${marker} 的結尾`)
}

describe("tokens.css 列印配色", () => {
  it("@media print 的變數和 [data-theme=\"light\"] 完全相同", () => {
    const light = declarations(blockAfter('[data-theme="light"] {'))
    const print = declarations(blockAfter("\n@media print {"))
    expect(Object.keys(light).length).toBeGreaterThan(10)
    expect(print).toEqual(light)
  })
})
