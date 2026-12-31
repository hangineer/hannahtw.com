// 只 import 型別：posthog-js 本身由 app/analytics/posthog.ts 延遲載入。
import type { CaptureResult, PostHogConfig } from "posthog-js"
import type { ConsentState } from "./consent"

export type PostHogConsentStatus = "granted" | "denied" | "pending"

export function posthogConsentAction(
  state: ConsentState,
  posthog: PostHogConsentStatus,
): "opt_in" | "clear" | null {
  if (state === "granted") return posthog === "granted" ? null : "opt_in"
  return posthog === "pending" ? null : "clear"
}

const EMAIL = /[\w.%+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi

function scrub(value: unknown): unknown {
  if (typeof value === "string") return value.replace(EMAIL, "[email]")
  if (Array.isArray(value)) return value.map(scrub)
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrub(v)]))
  }
  return value
}

/** before_send：事件內容裡的 Email 一律換成 [email]（spec FR-8a；research R3） */
export function scrubEmails(event: CaptureResult | null): CaptureResult | null {
  if (!event) return event
  event.properties = scrub(event.properties) as CaptureResult["properties"]
  if (event.$set) event.$set = scrub(event.$set) as CaptureResult["$set"]
  if (event.$set_once) event.$set_once = scrub(event.$set_once) as CaptureResult["$set_once"]
  return event
}

export function posthogOptions({ host }: { host: string }) {
  return {
    api_host: host,
    defaults: "2026-08-30",
    cookieless_mode: "on_reject",
    opt_out_capturing_by_default: true,
    persistence: "cookie",
    opt_out_capturing_persistence_type: "cookie",
    cookie_expiration: 365,
    // Cookie 只設在目前網域（不設到 .hannahtw.com），撤回時才刪得乾淨（clearPostHogStorage）
    cross_subdomain_cookie: false,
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
    // 型別沒有這一項，但執行時有效：不從 PostHog 伺服器載入額外程式
    disable_external_dependency_loading: true,
    advanced_disable_flags: true,
    person_profiles: "identified_only",
    before_send: scrubEmails,
  } satisfies Partial<PostHogConfig> & { disable_external_dependency_loading: boolean }
}

/**
 * 撤回同意時刪除 PostHog 的 Cookie（ph_、__ph_ 開頭）與 sessionStorage 的 ph_ 鍵（data-model StoragePolicy）
 * 瀏覽器封鎖儲存時，讀寫會丟 SecurityError；這時本來就沒有東西可刪（spec FR-10a）
 */
export function clearPostHogStorage() {
  const EXPIRED = "expires=Thu, 01 Jan 1970 00:00:00 GMT"
  try {
    for (const pair of document.cookie.split("; ")) {
      const name = pair.split("=")[0]!
      if (/^(__)?ph_/.test(name)) document.cookie = `${name}=; path=/; ${EXPIRED}`
    }
  } catch {
    // 讀不到 Cookie：沒有可刪的
  }
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith("ph_")) sessionStorage.removeItem(key)
    }
  } catch {
    // 讀不到 sessionStorage：沒有可刪的
  }
}
