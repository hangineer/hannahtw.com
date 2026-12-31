// data-model.md「主題偏好」；research R3
export type Theme = "dark" | "light"
export const THEME_KEY = "hannahtw:theme"

/** <meta name="theme-color">：手機網址列、Safari 分頁列的顏色，跟 tokens.css 的 --color-bg 一致 */
export const THEME_COLORS: Record<Theme, string> = { dark: "#0f1b26", light: "#f5f9fc" }

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme)
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement("meta")
    meta.name = "theme-color"
    document.head.appendChild(meta)
  }
  meta.content = THEME_COLORS[theme]
}

type ThemeStorage = Pick<Storage, "getItem" | "setItem">

/** 沒有值時為 dark；非法值視為 dark 並覆寫；storage 無法使用時安靜地回傳 dark */
export function readTheme(storage: ThemeStorage): Theme {
  try {
    const value = storage.getItem(THEME_KEY)
    if (value === "dark" || value === "light") return value
    if (value !== null) storage.setItem(THEME_KEY, "dark")
  } catch {
    // 隱私模式等情況：使用預設值
  }
  return "dark"
}

/** 切換並寫入；寫入失敗時仍回傳新主題（只是不會被記住） */
export function toggleTheme(current: Theme, storage: ThemeStorage): Theme {
  const next: Theme = current === "dark" ? "light" : "dark"
  try {
    storage.setItem(THEME_KEY, next)
  } catch {
    // 忽略
  }
  return next
}

/**
 * 放在 <head> 的 inline script（FR-12）：在第一次繪製前設定 <html data-theme> 與 theme-color。
 * 和 readTheme、applyTheme 規則相同；刻意寫成獨立字串，因為它不經過打包。
 * theme-color 的 meta 由這裡建立，不放在 SSR 的 head，以免主題不同時先閃一下預設色。
 */
export const THEME_INLINE_SCRIPT = `(function(){var t='dark';try{var v=localStorage.getItem('${THEME_KEY}');if(v==='light'||v==='dark'){t=v}}catch(e){}document.documentElement.setAttribute('data-theme',t);var m=document.createElement('meta');m.name='theme-color';m.content=t==='light'?'${THEME_COLORS.light}':'${THEME_COLORS.dark}';document.head.appendChild(m)})()`
