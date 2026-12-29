import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { addTemplate, addTypeTemplate, defineNuxtModule } from "@nuxt/kit"
import { parse } from "yaml"
import { CONTINENT_ORDER, type Continent } from "../app/utils/travel"
import type { Localized } from "./profile-schema"

export { CONTINENT_ORDER, type Continent }

/** Intl.DisplayNames 的名稱不順時，在這裡覆寫 */
export const NAME_OVERRIDES: Record<string, Localized> = {
  HK: { zh: "香港", en: "Hong Kong" },
  MO: { zh: "澳門", en: "Macau" },
}

const by = (continent: Continent, codes: string) =>
  Object.fromEntries(codes.split(" ").map((c) => [c, continent])) as Record<string, Continent>

/** 代碼 → 洲。新去的國家不在表裡時，建置會失敗並提醒補在這裡 */
export const CONTINENT: Record<string, Continent> = {
  // 土耳其橫跨歐亞，這裡算亞洲
  ...by(
    "asia",
    "TW JP KR KP CN HK MO MN TH VN SG MY ID PH KH LA MM BN TL IN NP BT LK MV BD PK AE QA SA OM BH KW JO IL LB IR IQ UZ KZ KG TJ TM GE AM AZ TR",
  ),
  // 俄羅斯橫跨歐亞，這裡算歐洲
  ...by(
    "europe",
    "GB IE FR DE NL BE LU CH AT IT ES PT GR MT CY DK NO SE FI IS EE LV LT PL CZ SK HU SI HR BA RS ME MK AL BG RO MD UA BY RU MC LI AD SM VA",
  ),
  ...by("north-america", "US CA MX GT BZ SV HN NI CR PA CU JM DO HT BS PR"),
  ...by("south-america", "BR AR CL PE CO EC BO PY UY VE"),
  ...by("oceania", "AU NZ FJ PG GU PW WS TO VU NC PF"),
  ...by("africa", "EG MA TN ZA KE TZ ET NG GH SN MU SC MG RW NA BW ZW"),
}

const displayNames = {
  zh: new Intl.DisplayNames(["zh-TW"], { type: "region" }),
  en: new Intl.DisplayNames(["en"], { type: "region" }),
}

/** 國名（繁中、英文）；覆寫表優先 */
export function countryName(code: string): Localized {
  return (
    NAME_OVERRIDES[code] ?? {
      zh: displayNames.zh.of(code) ?? code,
      en: displayNames.en.of(code) ?? code,
    }
  )
}

export type TravelGeo = Record<string, { name: Localized; continent: Continent }>

/** 產生 #travel-geo 的內容：只含傳入的代碼 */
export function buildTravelGeo(codes: Iterable<string>): TravelGeo {
  const geo: TravelGeo = {}
  for (const code of codes)
    if (CONTINENT[code]) geo[code] = { name: countryName(code), continent: CONTINENT[code] }
  return geo
}

const codesIn = (path: string) =>
  ((parse(readFileSync(path, "utf8")) ?? []) as { code: string }[]).map((p) => p.code)

export default defineNuxtModule({
  meta: { name: "travel-geo" },
  setup(_options, nuxt) {
    const root = nuxt.options.rootDir
    const useFixtures = process.env.E2E_FIXTURES === "1"
    const files = useFixtures
      ? ["tests/fixtures/data/travel.yml", "tests/fixtures/data/travel-multi.yml"]
      : ["data/travel.yml"]
    const paths = files.map((f) => resolve(root, f))
    const geo = buildTravelGeo(new Set(paths.flatMap(codesIn)))

    const template = addTemplate({
      filename: "travel-geo.mjs",
      getContents: () => `export default ${JSON.stringify(geo)}\n`,
    })
    nuxt.options.alias["#travel-geo"] = template.dst
    const typesModulePath = JSON.stringify(resolve(root, "modules/travel-geo"))
    addTypeTemplate(
      {
        filename: "types/travel-geo.d.ts",
        getContents: () =>
          `declare module '#travel-geo' {\n  const geo: import(${typesModulePath}).TravelGeo\n  export default geo\n}\n`,
      },
      { nuxt: true, nitro: true, node: true },
    )
    nuxt.options.watch.push(...paths)
  },
})
