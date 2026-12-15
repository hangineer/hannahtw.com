import type { TravelPlace } from "../../modules/site-data"

/** 台灣是家，不算進「去過 N 個國家／地區」 */
export const HOME_CODE = "TW"

/**
 * 「去過 N 個國家／地區」要連到哪裡。
 * V1.1 前是 null：只顯示文字、不連出去（關於我頁的旅行預覽內容差不多，連過去意義不大）。
 * 生活頁（V1.1）上線後改成 "/life"，文字後面會自動加上「→」。
 */
export const TRAVEL_LINK: string | null = null

/** 去過的國家／地區數 */
export function countVisited(places: readonly TravelPlace[]): number {
  return new Set(places.map((p) => p.code).filter((code) => code !== HOME_CODE)).size
}
