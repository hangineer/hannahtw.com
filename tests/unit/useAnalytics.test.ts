import { beforeEach, describe, expect, it, vi } from "vitest"

// 008 research R6、spec FR-10a
describe("useAnalytics", () => {
  beforeEach(() => disconnectAnalytics())

  it("PostHog 載入前排隊，載入後依序送出", () => {
    startQueueingEvents()
    const { track } = useAnalytics()
    track("email_click", { source: "footer" })
    track("career_form_click", { source: "home" })
    const capture = vi.fn()
    connectAnalytics(capture)
    expect(capture.mock.calls).toEqual([
      ["email_click", { source: "footer" }],
      ["career_form_click", { source: "home" }],
    ])
    track("email_click", { source: "about" })
    expect(capture).toHaveBeenLastCalledWith("email_click", { source: "about" })
  })

  it("沒有金鑰（沒呼叫 startQueueingEvents）時不排隊", () => {
    useAnalytics().track("email_click", { source: "footer" })
    const capture = vi.fn()
    connectAnalytics(capture)
    expect(capture).not.toHaveBeenCalled()
  })

  it("載入失敗後丟掉佇列、不再排隊", () => {
    startQueueingEvents()
    useAnalytics().track("email_click", { source: "footer" })
    disconnectAnalytics()
    const capture = vi.fn()
    connectAnalytics(capture)
    expect(capture).not.toHaveBeenCalled()
  })

  it("capture 丟錯時 track() 不丟錯", () => {
    startQueueingEvents()
    connectAnalytics(() => {
      throw new Error("blocked")
    })
    expect(() => useAnalytics().track("email_click", { source: "footer" })).not.toThrow()
  })

  it("照舊觸發 hannahtw:track（001）", () => {
    const seen: unknown[] = []
    window.addEventListener("hannahtw:track", (e) => seen.push((e as CustomEvent).detail))
    useAnalytics().track("email_click", { source: "footer" })
    expect(seen).toEqual([{ event: "email_click", props: { source: "footer" } }])
  })
})
