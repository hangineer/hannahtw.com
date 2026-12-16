// 在建置時從 assets/css/tokens.css 讀出色碼（地圖 SVG、OG 圖這類不能用 CSS 變數的地方用）。
// 深色主題在 @theme { … }，淺色在 [data-theme="light"] { … }。找不到時丟出錯誤，讓建置失敗。

export type Theme = "dark" | "light"

const SELECTOR: Record<Theme, { selector: string; where: string }> = {
  dark: { selector: "@theme {", where: "@theme" },
  light: { selector: '[data-theme="light"] {', where: "淺色" },
}

/** 讀出某個主題中，keys 對應的 CSS 變數色碼（#rrggbb，小寫） */
export function readTokenHexes<K extends string>(
  css: string,
  theme: Theme,
  keys: Record<K, string>,
): Record<K, string> {
  const { selector, where } = SELECTOR[theme]
  const start = css.indexOf(selector)
  if (start < 0) throw new Error(`tokens.css 找不到 ${selector}`)
  const text = css.slice(start, css.indexOf("}", start))
  return Object.fromEntries(
    Object.entries(keys).map(([k, v]) => {
      const m = new RegExp(`${v as string}:\\s*(#[0-9a-fA-F]{6})`).exec(text)
      if (!m) throw new Error(`tokens.css 的 ${where} 缺少 ${v as string}`)
      return [k, m[1]!.toLowerCase()]
    }),
  ) as Record<K, string>
}
