// consent 在瀏覽器啟動時由 app/plugins/consent.client.ts 從 localStorage 讀入；伺服器端一律是 unset。
import { CONSENT_KEY, type ConsentState } from "../utils/consent"

export function useConsent() {
  const consent = useState<ConsentState>("consent", () => "unset")
  // 首次造訪自動出現的橫幅不靠這個值（見 utils/consent.ts 的 shouldShowBanner）
  const isBannerReopened = useState("consentBannerReopened", () => false)

  /** 記錄訪客的選擇並關閉橫幅；對外用 grant()／deny() */
  function save(choice: "granted" | "denied"): void {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice)
    } catch {
      // 瀏覽器封鎖儲存時，選擇只在記憶體中有效，重新整理後橫幅會再出現（008 FR-5a）
    }
    consent.value = choice
    isBannerReopened.value = false
  }

  function reopenBanner(): void {
    isBannerReopened.value = true
  }

  /** 接受 Cookie */
  const grant = () => save("granted")
  /** 拒絕 Cookie（或撤回同意） */
  const deny = () => save("denied")

  return {
    consent: readonly(consent),
    isBannerReopened: readonly(isBannerReopened),
    grant,
    deny,
    reopenBanner,
  }
}
