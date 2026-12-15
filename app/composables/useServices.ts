import services from "#services"

/** 取得 data/services.yml 的服務卡片；檔案裡的順序就是畫面上的順序 */
export function useServices() {
  return { services, ...useSiteLang() }
}
