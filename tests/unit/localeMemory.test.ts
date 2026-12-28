import { describe, expect, it } from "vitest"
import {
  CONSENT_KEY,
  LOCALE_COOKIE,
  ROOT_REDIRECT_SCRIPT,
  clearLocaleCookie,
  consentChangeAction,
  localeCookie,
  readConsent,
  readLocaleCookie,
  rootRedirectTarget,
} from "../../app/utils/localeMemory"

// specs/007-i18n/data-model.md「RootRedirect」「LocaleCookie」「ConsentState」
const CHROME = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140 Safari/537.36"
const target = (languages: string[], cookie = "", userAgent = CHROME) =>
  rootRedirectTarget({ userAgent, cookie, languages })

describe("rootRedirectTarget", () => {
  it("爬蟲不跳轉", () => {
    expect(target(["en-US"], "", "Mozilla/5.0 (compatible; Googlebot/2.1)")).toBeNull()
    expect(target(["en-US"], "", `${CHROME} Chrome-Lighthouse`)).toBeNull()
    expect(target(["en-US"], "", "Mozilla/5.0 (compatible; bingbot/2.0)")).toBeNull()
  })

  it("有記住的語系時以 Cookie 為準", () => {
    expect(target(["zh-TW"], `${LOCALE_COOKIE}=en`)).toBe("/en")
    expect(target(["en-US"], `${LOCALE_COOKIE}=zh-TW`)).toBeNull()
    expect(target(["en-US"], `other=1; ${LOCALE_COOKIE}=zh-TW; x=2`)).toBeNull()
  })

  it("Cookie 值不合法時視為沒有記住", () => {
    expect(target(["en-US"], `${LOCALE_COOKIE}=ja`)).toBe("/en")
    expect(target(["zh-TW"], `${LOCALE_COOKIE}=ja`)).toBeNull()
  })

  it("依瀏覽器語言清單，第一個中文或英文項目是英文才跳轉", () => {
    expect(target(["en-US"])).toBe("/en")
    expect(target(["en-GB", "zh-TW"])).toBe("/en")
    expect(target(["ja", "en"])).toBe("/en")
    expect(target(["EN"])).toBe("/en")
    expect(target(["zh-TW", "en"])).toBeNull()
    expect(target(["ja", "ko"])).toBeNull()
    expect(target([])).toBeNull()
  })

  it("inline script 由同一個函式組成，並保留查詢字串與 hash", () => {
    expect(ROOT_REDIRECT_SCRIPT).toContain(rootRedirectTarget.toString())
    expect(ROOT_REDIRECT_SCRIPT).toContain("location.search")
    expect(ROOT_REDIRECT_SCRIPT).toContain("location.hash")
    expect(ROOT_REDIRECT_SCRIPT).toContain("location.replace")
  })
})

describe("語系 Cookie", () => {
  it("名稱、值與屬性", () => {
    expect(localeCookie("en")).toBe(
      "hannahtw_lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure",
    )
    expect(localeCookie("zh-TW")).toMatch(/^hannahtw_lang=zh-TW;/)
  })

  it("刪除用 Max-Age=0", () => {
    expect(clearLocaleCookie()).toBe("hannahtw_lang=; Path=/; Max-Age=0; SameSite=Lax; Secure")
  })

  it("讀取：只接受 zh-TW 與 en", () => {
    expect(readLocaleCookie("hannahtw_lang=en")).toBe("en")
    expect(readLocaleCookie("a=1; hannahtw_lang=zh-TW")).toBe("zh-TW")
    expect(readLocaleCookie("hannahtw_lang=ja")).toBeNull()
    expect(readLocaleCookie("")).toBeNull()
  })
})

describe("同意狀態", () => {
  const storage = (v?: string) => ({ getItem: (k: string) => (k === CONSENT_KEY ? (v ?? null) : null) })

  it("鍵名為 hannahtw:consent", () => expect(CONSENT_KEY).toBe("hannahtw:consent"))

  it("讀取：沒有值或不合法時為 unset", () => {
    expect(readConsent(storage("granted"))).toBe("granted")
    expect(readConsent(storage("denied"))).toBe("denied")
    expect(readConsent(storage())).toBe("unset")
    expect(readConsent(storage("yes"))).toBe("unset")
    expect(
      readConsent({
        getItem: () => {
          throw new Error("隱私模式")
        },
      }),
    ).toBe("unset")
  })

  it("變成 granted 時寫入、變成 denied 時刪除、其他不動作", () => {
    expect(consentChangeAction("unset", "granted")).toBe("write")
    expect(consentChangeAction("denied", "granted")).toBe("write")
    expect(consentChangeAction("granted", "denied")).toBe("clear")
    expect(consentChangeAction("unset", "denied")).toBe("clear")
    expect(consentChangeAction("granted", "granted")).toBeNull()
    expect(consentChangeAction("granted", "unset")).toBeNull()
  })
})
