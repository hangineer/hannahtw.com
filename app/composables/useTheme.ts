import { toggleTheme as nextTheme } from "~/utils/theme"

// contracts §5：{ theme, toggleTheme }
// <html data-theme> 由 head 的 inline script 在載入時設定（THEME_INLINE_SCRIPT），
// 這裡只在切換時更新，不交給 useHead 管理，避免 hydration 時被重設成預設值。
export function useTheme() {
  const theme = useState<Theme>("theme", () => "dark")

  onMounted(() => {
    theme.value = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"
  })

  function toggleTheme() {
    theme.value = nextTheme(theme.value, window.localStorage)
    applyTheme(theme.value)
  }

  return { theme, toggleTheme }
}
