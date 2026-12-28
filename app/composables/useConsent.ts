// state 在瀏覽器啟動時由 app/plugins/locale-memory.client.ts 從 localStorage 讀入；伺服器端一律是 unset。
import { CONSENT_KEY, type ConsentState } from "../utils/localeMemory"

export function useConsent() {
  const state = useState<ConsentState>("consent", () => "unset")

  /** 記錄訪客的選擇；對外用 grant()／deny()（008 橫幅的「接受」「拒絕」） */
  function save(choice: "granted" | "denied"): void {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice)
    } catch {
      // 隱私模式寫不進去時，只在這次瀏覽中生效
    }
    state.value = choice
  }

  function reopen(): void {
    // 008 實作：重新開啟 Cookie 同意橫幅
  }

  /** 接受 Cookie */
  const grant = () => save("granted")
  /** 拒絕 Cookie（或撤回同意） */
  const deny = () => save("denied")

  return { state: readonly(state), grant, deny, reopen }
}
