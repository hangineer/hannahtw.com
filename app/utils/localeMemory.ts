export type SiteLocale = "zh-TW" | "en"
export type ConsentState = "unset" | "granted" | "denied"

/** 語系 Cookie 名稱（data-model LocaleCookie） */
export const LOCALE_COOKIE = "hannahtw_lang"
export const CONSENT_KEY = "hannahtw:consent"

const ONE_YEAR = 60 * 60 * 24 * 365

/**
 * 開啟 / 時要不要跳到 /en（007 FR-6、FR-7）。
 * 會被轉成字串放進 head 的 inline script（ROOT_REDIRECT_SCRIPT），
 * 所以函式內不可以引用外部的變數或函式。
 */
export function rootRedirectTarget(input: {
  userAgent: string
  cookie: string
  languages: readonly string[]
}): "/en" | null {
  if (/bot|crawl|spider|slurp|lighthouse/i.test(input.userAgent)) return null
  const m = /(?:^|;\s*)hannahtw_lang=([^;]*)/.exec(input.cookie)
  const remembered = m ? m[1] : ""
  if (remembered === "en") return "/en"
  if (remembered === "zh-TW") return null
  for (const raw of input.languages) {
    const lang = String(raw).toLowerCase()
    if (lang === "en" || lang.indexOf("en-") === 0) return "/en"
    if (lang === "zh" || lang.indexOf("zh-") === 0) return null
  }
  return null
}

/**
 * 只放在中文首頁（/）的 head：在畫面繪製前決定是否跳到 /en，保留查詢字串與 hash
 * 寫成字串的原因： 要放進 head 的 inline script，不經過打包，避免首頁先載入中文再跳到英文（頁面會閃爍）
 */
export const ROOT_REDIRECT_SCRIPT = `(function () {
  try {
    if (location.pathname !== "/") return
    var target = (${rootRedirectTarget.toString()})({
      userAgent: navigator.userAgent,
      cookie: document.cookie,
      languages: navigator.languages || [navigator.language],
    })
    if (target) location.replace(target + location.search + location.hash)
  } catch (e) {}
})()`

export function localeCookie(code: SiteLocale): string {
  return `${LOCALE_COOKIE}=${code}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax; Secure`
}

export function clearLocaleCookie(): string {
  return `${LOCALE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`
}

export function readLocaleCookie(cookie: string): SiteLocale | null {
  const m = new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]*)`).exec(cookie)
  const v = m?.[1]
  return v === "zh-TW" || v === "en" ? v : null
}

export function readConsent(storage: Pick<Storage, "getItem">): ConsentState {
  try {
    const v = storage.getItem(CONSENT_KEY)
    return v === "granted" || v === "denied" ? v : "unset"
  } catch {
    return "unset"
  }
}

export function consentChangeAction(
  prev: ConsentState,
  next: ConsentState,
): "write" | "clear" | null {
  if (prev === next) return null
  if (next === "granted") return "write"
  if (next === "denied") return "clear"

  return null
}
