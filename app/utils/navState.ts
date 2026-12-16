// data-model.md「導覽連結」：順序與數量由 FR-2 規定，屬於規格常數，不放資料檔
export type NavKey = "about" | "blog" | "projects" | "resume" | "travel"
export type NavState = "page" | "section" | null

export const NAV_LINKS: ReadonlyArray<{ key: NavKey; path: string; labelKey: string }> = [
  { key: "about", path: "/about", labelKey: "nav.about" },
  { key: "blog", path: "/blog", labelKey: "nav.blog" },
  { key: "projects", path: "/projects", labelKey: "nav.projects" },
  { key: "resume", path: "/resume", labelKey: "nav.resume" },
  { key: "travel", path: "/travel", labelKey: "nav.travel" },
]

function normalize(path: string): string {
  const withoutLocale = path.replace(/^\/en(?=\/|$)/, "") || "/"
  return withoutLocale.length > 1 ? withoutLocale.replace(/\/+$/, "") : withoutLocale
}

/** research R4：等於連結 → page；在連結底下 → section；其他（含首頁）→ null */
export function navStateFor(currentPath: string, linkPath: string): NavState {
  const path = normalize(currentPath)
  if (path === linkPath) return "page"
  if (path.startsWith(`${linkPath}/`)) return "section"
  return null
}
