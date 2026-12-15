import { describe, expect, it } from "vitest"
import { readTokenColors, renderTravelMap } from "../../modules/travel-map"

// 首頁地圖縮圖：顏色對不對、小地方有沒有畫成圓點、檔案夠不夠小
const colors = { visited: "#111111", home: "#222222", unvisited: "#333333", stroke: "#444444" }
const city = [{ zh: "城", en: "City" }]
const places = ["TW", "JP", "HK", "MO"].map((code) => ({ code, cities: city }))

describe("renderTravelMap", () => {
  const svg = renderTravelMap(places, colors)

  it("去過的國家用 visited 色、台灣用 home 色、其他用 unvisited 色", () => {
    expect(svg).toMatch(/<path data-code="JP" fill="#111111"/)
    expect(svg).toMatch(/<path data-code="TW" fill="#222222"/)
    expect(svg).toMatch(/<path[^>]*fill="#333333"/)
  })

  it("香港、澳門在 110m 圖上沒有形狀，以圓點標示", () => {
    expect(svg).toMatch(/<circle data-code="HK"[^>]*fill="#111111"/)
    expect(svg).toMatch(/<circle data-code="MO"[^>]*fill="#111111"/)
  })

  it("只使用傳入的 tokens 顏色", () => {
    const used = new Set(svg.match(/#[0-9a-f]{6}\b/gi))
    expect([...used].every((c) => Object.values(colors).includes(c.toLowerCase()))).toBe(true)
  })

  it("檔案 ≤ 40 KB", () => {
    expect(Buffer.byteLength(svg)).toBeLessThanOrEqual(40 * 1024)
  })
})

describe("readTokenColors", () => {
  it("從 tokens.css 讀出深色與淺色的地圖顏色", () => {
    const css = `
@theme {
  --color-map-visited: #7ccbe8;
  --color-map-home: #f2a65a;
  --color-map-unvisited: #24394a;
  --color-map-stroke: #0f1b26;
}
[data-theme="light"] {
  --color-map-visited: #7ccbe8;
  --color-map-home: #a8500f;
  --color-map-unvisited: #d3e0ea;
  --color-map-stroke: #f5f9fc;
}`
    expect(readTokenColors(css)).toEqual({
      dark: { visited: "#7ccbe8", home: "#f2a65a", unvisited: "#24394a", stroke: "#0f1b26" },
      light: { visited: "#7ccbe8", home: "#a8500f", unvisited: "#d3e0ea", stroke: "#f5f9fc" },
    })
  })
})
