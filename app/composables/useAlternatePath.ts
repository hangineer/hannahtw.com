/**
 * 讓頁面覆寫「另一語系的對應頁」（007 FR-2、research R6）。
 * 預設由 @nuxtjs/i18n 換掉網址前綴；但列表第 N 頁在另一語系可能不存在，
 * 這時頁面呼叫 set({ en: "/blog" })，語系選單與 hreflang 都改用這個路徑。
 * 覆寫值綁定設定時的路由，換頁後自動失效，不必手動清除。
 */
type Overrides = { path: string; map: Record<string, string> }

export function useAlternatePath() {
  const route = useRoute()
  const localePath = useLocalePath()
  const state = useState<Overrides | null>("alternate-path", () => null)

  /** map 的值是不含語系前綴的路徑，例如 { en: "/blog" } */
  function set(map: Record<string, string>) {
    state.value = { path: route.path, map }
  }

  /** 語系 code 的覆寫路徑（已加上語系前綴）；沒有覆寫時回傳 fallback */
  function resolve(code: string, fallback: string): string {
    const o = state.value
    const path = o && o.path === route.path ? o.map[code] : undefined
    return path ? localePath(path, code as never) : fallback
  }

  return { set, resolve }
}
