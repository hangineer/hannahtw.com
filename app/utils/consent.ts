export type ConsentState = "unset" | "granted" | "denied"

export const CONSENT_KEY = "hannahtw:consent"

/** 讀取同意狀態；沒有值、不合法或讀不到 storage 時為 unset */
export function readConsent(storage: Pick<Storage, "getItem">): ConsentState {
  try {
    const v = storage.getItem(CONSENT_KEY)
    return v === "granted" || v === "denied" ? v : "unset"
  } catch {
    return "unset"
  }
}

export function shouldShowBanner(
  consent: ConsentState,
  hasGpc: boolean,
  isReopened: boolean,
): boolean {
  return isReopened || (consent === "unset" && !hasGpc)
}

/**
 * 放在每頁 head 的 inline script（008 research R8）：在畫面繪製前決定要不要顯示 Cookie 同意橫幅，
 * 寫在 <html data-consent-banner="show">，橫幅的顯示由 CSS 控制。
 * 橫幅因此跟頁面一起出現（不延後 LCP），已選擇的訪客也不會看到閃一下。
 * 讀不到 localStorage 時當作未選擇（FR-5a）。
 */
export const CONSENT_INLINE_SCRIPT = `(function(){var s;try{s=localStorage.getItem(${JSON.stringify(CONSENT_KEY)})}catch(e){}if(!s&&navigator.globalPrivacyControl!==true)document.documentElement.setAttribute("data-consent-banner","show")})()`
