import type { CaptureResult } from "posthog-js"
import { describe, expect, it, vi } from "vitest"
import {
  clearPostHogStorage,
  posthogConsentAction,
  posthogOptions,
  scrubEmails,
} from "../../app/utils/analytics"

// 008 data-model「PostHog 對應」、research R1
describe("posthogConsentAction", () => {
  it.each([
    ["granted", "pending", "opt_in"],
    ["granted", "denied", "opt_in"],
    ["granted", "granted", null],
    ["denied", "granted", "clear"],
    ["unset", "granted", "clear"],
    ["denied", "denied", "clear"],
    ["denied", "pending", null],
    ["unset", "pending", null],
  ] as const)("網站 %s、PostHog %s → %s", (state, ph, action) => {
    expect(posthogConsentAction(state, ph)).toBe(action)
  })
})

// research R3、spec FR-8a、FR-12
describe("scrubEmails", () => {
  const event = (properties: Record<string, unknown>) =>
    ({ uuid: "u", event: "$autocapture", properties }) as CaptureResult

  it("把 Email 換成 [email]", () => {
    const e = scrubEmails(
      event({
        $el_text: "hello@example.com",
        $elements_chain: 'a:attr__href="mailto:hello@example.com"',
        $current_url: "https://hannahtw.com/?from=a.b@x.io",
        $elements: [{ attr__href: "mailto:hello@example.com", $el_text: "寫信 hello@example.com" }],
      }),
    )!
    expect(e.properties).toEqual({
      $el_text: "[email]",
      $elements_chain: 'a:attr__href="mailto:[email]"',
      $current_url: "https://hannahtw.com/?from=[email]",
      $elements: [{ attr__href: "mailto:[email]", $el_text: "寫信 [email]" }],
    })
  })

  it("沒有 Email 的值不變", () => {
    const props = {
      $el_text: "閱讀更多",
      $current_url: "https://hannahtw.com/blog",
      source: "footer",
    }
    expect(scrubEmails(event({ ...props }))!.properties).toEqual(props)
  })

  it("null 事件原樣回傳", () => expect(scrubEmails(null)).toBeNull())
})

// contracts §4
describe("posthogOptions", () => {
  const o = posthogOptions({ host: "https://us.i.posthog.com" })

  it("同意與儲存", () => {
    expect(o).toMatchObject({
      api_host: "https://us.i.posthog.com",
      defaults: "2026-08-30",
      cookieless_mode: "on_reject",
      opt_out_capturing_by_default: true,
      persistence: "cookie",
      opt_out_capturing_persistence_type: "cookie",
      cookie_expiration: 365,
      cross_subdomain_cookie: false,
      person_profiles: "identified_only",
    })
  })

  it("只開頁面瀏覽、離開頁面、自動擷取點擊（FR-8a）", () => {
    expect(o).toMatchObject({
      capture_pageview: "history_change",
      autocapture: { dom_event_allowlist: ["click"] },
      capture_heatmaps: false,
      capture_dead_clicks: false,
      rageclick: false,
      capture_exceptions: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_conversations: true,
      disable_product_tours: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
    })
    expect(o).not.toHaveProperty("capture_pageleave") // 預設 if_capture_pageview
  })

  it("before_send 是 scrubEmails", () => expect(o.before_send).toBe(scrubEmails))
})

// data-model StoragePolicy：撤回時刪除 PostHog 的 Cookie 與 sessionStorage
describe("clearPostHogStorage", () => {
  it("刪除 ph_、__ph_ 開頭的 Cookie 與 sessionStorage，其他不動", () => {
    document.cookie = "ph_phc_x_posthog=1; path=/"
    document.cookie = "__ph_opt_in_out_phc_x=1; path=/"
    document.cookie = "other=1; path=/"
    sessionStorage.setItem("ph_phc_x_window_id", "1")
    sessionStorage.setItem("keep", "1")
    clearPostHogStorage()
    expect(document.cookie).toBe("other=1")
    expect(sessionStorage.getItem("ph_phc_x_window_id")).toBeNull()
    expect(sessionStorage.getItem("keep")).toBe("1")
  })

  it("瀏覽器封鎖儲存（讀取會丟錯）時不報錯（spec FR-10a）", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError")
    }
    const session = vi.spyOn(window, "sessionStorage", "get").mockImplementation(blocked)
    const cookie = vi.spyOn(document, "cookie", "get").mockImplementation(blocked)
    try {
      expect(() => clearPostHogStorage()).not.toThrow()
    } finally {
      session.mockRestore()
      cookie.mockRestore()
    }
  })
})
