import travel from "#travel"

/** 取得 data/travel.yml 的旅行足跡資料 */
export function useTravel() {
  return { places: travel, ...useSiteLang() }
}
