import type { TravelPlace } from "../../modules/site-data"

/** 台灣是家，不算進「去過 N 個國家／地區」 */
export const HOME_CODE = "TW"

/** 去過的國家／地區數 */
export function countVisited(places: readonly TravelPlace[]): number {
  return new Set(places.map((p) => p.code).filter((code) => code !== HOME_CODE)).size
}

export type Continent = "asia" | "europe" | "north-america" | "south-america" | "oceania" | "africa"

export const CONTINENT_ORDER: readonly Continent[] = [
  "asia",
  "europe",
  "north-america",
  "south-america",
  "oceania",
  "africa",
]

export function visibleCities(country: string, cities: readonly string[]): string[] {
  return cities.length === 1 && cities[0] === country ? [] : [...cities]
}

/** 城市數：所有地點的城市加總，台灣也算（009 FR-1） */
export function countCities(places: readonly TravelPlace[]): number {
  return places.reduce((sum, p) => sum + p.cities.length, 0)
}

export type ContinentGroup = { continent: Continent; places: TravelPlace[] }

/**
 * 依洲分組（specs/009-travel/data-model.md「分組」）：
 * 洲依去過的國家數（不含台灣）由多到少，相同時依 CONTINENT_ORDER；
 * 洲內維持 travel.yml 的順序，台灣固定在所屬洲的第一個；沒有地點的洲不輸出。
 */
export function groupByContinent(
  places: readonly TravelPlace[],
  continentOf: (code: string) => Continent,
): ContinentGroup[] {
  const groups = new Map<Continent, TravelPlace[]>()
  for (const p of places) {
    const c = continentOf(p.code)
    const list = groups.get(c) ?? []
    if (p.code === HOME_CODE) list.unshift(p)
    else list.push(p)
    groups.set(c, list)
  }
  const visited = (list: TravelPlace[]) => list.filter((p) => p.code !== HOME_CODE).length
  return [...groups]
    .map(([continent, list]) => ({ continent, places: list }))
    .sort(
      (a, b) =>
        visited(b.places) - visited(a.places) ||
        CONTINENT_ORDER.indexOf(a.continent) - CONTINENT_ORDER.indexOf(b.continent),
    )
}
