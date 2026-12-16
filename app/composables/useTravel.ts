import travel from "#travel"
import geo from "#travel-geo"

/** 取得 data/travel.yml 的旅行足跡資料，以及建置時算好的國名與洲別（#travel-geo） */
export function useTravel() {
  return { places: travel, geo, ...useSiteLang() }
}
