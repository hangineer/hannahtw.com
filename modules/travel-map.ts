// 建置時依 data/travel.yml 畫出旅行足跡頁 /travel 的世界地圖，存成兩張 SVG 圖片：
// /images/travel-map-dark.svg（深色主題）、/images/travel-map-light.svg（淺色主題）。
// - 在建置時畫好，訪客的瀏覽器就不用下載畫地圖的 d3 套件，頁面比較快。
// - 顏色從 assets/css/tokens.css 讀，改配色只要改 tokens，地圖會跟著變。
// - 新加坡、香港、澳門這類太小的地方，在世界地圖上看不到，改畫成一個圓點。
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import { addTemplate, addTypeTemplate, defineNuxtModule } from "@nuxt/kit"
import { geoArea, geoCentroid, geoEqualEarth, geoPath } from "d3-geo"
import countries from "i18n-iso-countries"
import { feature } from "topojson-client"
import { presimplify, quantile, simplify } from "topojson-simplify"
import type { Feature, FeatureCollection, Geometry } from "geojson"
import type { GeometryCollection, Topology } from "topojson-specification"
import { parse } from "yaml"
import type { TravelPlace } from "./site-data"

export type MapColors = { visited: string; home: string; unvisited: string; stroke: string }

const HOME = "TW"
const WIDTH = 640
/** 面積小於這個值的地方改畫圓點（單位是球面度，新加坡約 0.0000018） */
const SMALL_AREA = 0.00002
const DOT_RADIUS = 1.6

const require = createRequire(import.meta.url)

/** 地圖輪廓的簡化程度：數字越小，邊界越粗略、檔案越小（0.15 時約 17 KB） */
const DETAIL = 0.15
/** 南極洲（代碼 010）不畫，地圖可以少一大塊空白 */
const ANTARCTICA = "010"

function countriesFrom(file: string, detail = 1): Feature<Geometry, { name: string }>[] {
  let topo = require(`world-atlas/${file}`) as Topology<{ countries: GeometryCollection }>
  if (detail < 1) {
    const pre = presimplify(topo)
    topo = simplify(pre, quantile(pre, detail)) as typeof topo
  }
  const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<
    Geometry,
    { name: string }
  >
  return fc.features
}

let cache: { coarse: ReturnType<typeof countriesFrom>; fine: ReturnType<typeof countriesFrom> }
function atlas() {
  cache ??= {
    coarse: countriesFrom("countries-110m.json", DETAIL).filter((f) => String(f.id) !== ANTARCTICA),
    fine: countriesFrom("countries-50m.json"),
  }
  return cache
}

const numeric = (code: string) => countries.alpha2ToNumeric(code)

/** 產生一張地圖的 SVG 字串 */
export function renderTravelMap(places: readonly TravelPlace[], colors: MapColors): string {
  const { coarse, fine } = atlas()
  const land: FeatureCollection = { type: "FeatureCollection", features: coarse }
  const projection = geoEqualEarth().fitWidth(WIDTH, land)
  // 縮圖只有 640 px 寬，座標取到整數就夠，檔案小很多
  const path = geoPath(projection).digits(0)
  const [[, y0], [, y1]] = path.bounds(land)
  const height = Math.ceil(y1 - y0)

  const visited = new Map(places.map((p) => [numeric(p.code), p.code]))
  const fillFor = (code: string | undefined) =>
    code === HOME ? colors.home : code ? colors.visited : colors.unvisited

  const shapes: string[] = []
  const unvisited: string[] = []
  const drawn = new Set<string>()
  for (const f of coarse) {
    const id = f.id === undefined ? undefined : String(f.id)
    const code = id ? visited.get(id) : undefined
    const d = path(f)
    if (!d) continue
    if (code && geoArea(f) < SMALL_AREA) continue // 太小，下面改畫圓點
    if (!code) {
      unvisited.push(d) // 沒去過的國家合併成一個 path
      continue
    }
    drawn.add(code)
    shapes.push(`<path data-code="${code}" fill="${fillFor(code)}" d="${d}"/>`)
  }

  const dots: string[] = []
  for (const p of places) {
    if (drawn.has(p.code)) continue
    const f = fine.find((x) => String(x.id) === numeric(p.code))
    if (!f) continue
    const xy = projection(geoCentroid(f))
    if (!xy) continue
    dots.push(
      `<circle data-code="${p.code}" cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="${DOT_RADIUS}" fill="${fillFor(p.code)}"/>`,
    )
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}">` +
    `<g stroke="${colors.stroke}" stroke-width="0.4">` +
    `<path fill="${colors.unvisited}" d="${unvisited.join("")}"/>${shapes.join("")}</g>` +
    dots.join("") +
    `</svg>\n`
  )
}

const KEYS: Record<keyof MapColors, string> = {
  visited: "--color-map-visited",
  home: "--color-map-home",
  unvisited: "--color-map-unvisited",
  stroke: "--color-map-stroke",
}

/** 從 tokens.css 讀出深色（@theme）與淺色（[data-theme="light"]）的地圖顏色 */
export function readTokenColors(css: string): { dark: MapColors; light: MapColors } {
  const block = (selector: string) => {
    const start = css.indexOf(selector)
    if (start < 0) throw new Error(`tokens.css 找不到 ${selector}`)
    return css.slice(start, css.indexOf("}", start))
  }
  const read = (text: string, where: string) =>
    Object.fromEntries(
      Object.entries(KEYS).map(([k, v]) => {
        const m = new RegExp(`${v}:\\s*(#[0-9a-fA-F]{6})`).exec(text)
        if (!m) throw new Error(`tokens.css 的 ${where} 缺少 ${v}`)
        return [k, m[1]!.toLowerCase()]
      }),
    ) as MapColors
  return {
    dark: read(block("@theme {"), "@theme"),
    light: read(block('[data-theme="light"] {'), "淺色"),
  }
}

export default defineNuxtModule({
  meta: { name: "travel-map" },
  setup(_options, nuxt) {
    const root = nuxt.options.rootDir
    // 跑 E2E 測試時讀測試資料，地圖才會和頁面上的清單、數字一致
    const useFixtures = process.env.E2E_FIXTURES === "1"

    const outDir = resolve(
      root,
      `node_modules/.cache/hannahtw/${useFixtures ? "travel-map-e2e" : "travel-map"}`,
    )
    const travelFile = resolve(
      root,
      useFixtures ? "tests/fixtures/data/travel.yml" : "data/travel.yml",
    )
    const places = (parse(readFileSync(travelFile, "utf8")) ?? []) as TravelPlace[]
    const colors = readTokenColors(readFileSync(resolve(root, "assets/css/tokens.css"), "utf8"))

    mkdirSync(outDir, { recursive: true })
    const dark = renderTravelMap(places, colors.dark)
    writeFileSync(resolve(outDir, "travel-map-dark.svg"), dark)
    writeFileSync(resolve(outDir, "travel-map-light.svg"), renderTravelMap(places, colors.light))

    // 把圖片的寬高交給 <img width height>，圖片載入前就先留好位置，頁面才不會跳動
    const [, width, height] = /width="(\d+)" height="(\d+)"/.exec(dark)!
    const template = addTemplate({
      filename: "travel-map.mjs",
      getContents: () =>
        `export default ${JSON.stringify({ width: +width!, height: +height!, dark: "/images/travel-map-dark.svg", light: "/images/travel-map-light.svg" })}\n`,
    })
    nuxt.options.alias["#travel-map"] = template.dst
    addTypeTemplate({
      filename: "types/travel-map.d.ts",
      getContents: () =>
        "declare module '#travel-map' {\n  const map: { width: number; height: number; dark: string; light: string }\n  export default map\n}\n",
    })
    nuxt.options.watch.push(
      travelFile,
      resolve(root, "assets/css/tokens.css"),
    )

    nuxt.options.nitro.publicAssets ??= []
    nuxt.options.nitro.publicAssets.push({ dir: outDir, baseURL: "/images", maxAge: 0 })
  },
})
