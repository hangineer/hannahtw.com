// FR-8a；data-model.md「最後更新日期對照表」「頁面內容來源」
export type Lang = "zh" | "en"
export type LastUpdatedMap = Record<string, string>

const TZ = "Asia/Taipei"

/**
 * 取 sources 中最新的日期；{locale} 換成 zh 或 en；沒有任何可用來源時回傳 null。
 * 來源以 / 結尾代表整個資料夾（例如首頁的 content/zh/blog/），取資料夾裡最新的檔案日期。
 */
export function latestUpdate(
  sources: readonly string[] | undefined,
  lang: Lang,
  map: LastUpdatedMap,
): Date | null {
  if (!sources?.length) return null
  const times = sources
    .flatMap((s) => {
      const key = s.replace("{locale}", lang)
      if (!key.endsWith("/")) return [map[key]]
      return Object.keys(map)
        .filter((file) => file.startsWith(key))
        .map((file) => map[file])
    })
    .filter((v): v is string => typeof v === "string")
    .map((v) => new Date(v).getTime())
    .filter((t) => !Number.isNaN(t))
  return times.length ? new Date(Math.max(...times)) : null
}

/** <time datetime> 用的 YYYY-MM-DD，以台北時間計算 */
export function isoDay(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

/** 中文 2026/12/11；英文 Dec 11, 2026 */
export function formatLastUpdated(date: Date, lang: Lang): string {
  if (lang === "en") {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date)
  }
  return isoDay(date).replaceAll("-", "/")
}
