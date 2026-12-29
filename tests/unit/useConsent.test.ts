import { beforeEach, describe, expect, it, vi } from "vitest"
import { CONSENT_KEY, readConsent, shouldShowBanner } from "../../app/utils/consent"

// 008 data-model「ConsentBanner」、spec FR-5a、FR-7b
describe("shouldShowBanner", () => {
  it("未選擇時出現", () => expect(shouldShowBanner("unset", false, false)).toBe(true))
  it("已選擇時不出現", () => {
    expect(shouldShowBanner("granted", false, false)).toBe(false)
    expect(shouldShowBanner("denied", false, false)).toBe(false)
  })
  it("GPC 開啟且未選擇時不自動出現", () => expect(shouldShowBanner("unset", true, false)).toBe(false))
  it("reopenBanner() 打開時一律出現（含 GPC、已選擇）", () => {
    expect(shouldShowBanner("unset", true, true)).toBe(true)
    expect(shouldShowBanner("granted", false, true)).toBe(true)
  })
})

// 007 data-model「ConsentState」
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
})

describe("useConsent", () => {
  beforeEach(() => {
    localStorage.clear()
    useState("consent").value = "unset"
    useState("consentBannerReopened").value = false
  })

  it("reopenBanner() 打開橫幅，grant()／deny() 關閉", () => {
    const c = useConsent()
    c.reopenBanner()
    expect(c.isBannerReopened.value).toBe(true)
    c.grant()
    expect(c.isBannerReopened.value).toBe(false)
    expect(c.consent.value).toBe("granted")
    c.reopenBanner()
    c.deny()
    expect(c.isBannerReopened.value).toBe(false)
    expect(c.consent.value).toBe("denied")
    expect(localStorage.getItem("hannahtw:consent")).toBe("denied")
  })

  it("localStorage 寫不進去時，consent 仍更新（FR-5a）", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    const c = useConsent()
    c.grant()
    expect(c.consent.value).toBe("granted")
    spy.mockRestore()
  })
})
