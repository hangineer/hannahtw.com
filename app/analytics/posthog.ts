// 008 research R5：slim 版 posthog-js 加上自動擷取點擊與 SPA 的頁面瀏覽，由 posthog.client.ts 延遲載入。
import posthog from "posthog-js/dist/module.slim"
import { AnalyticsExtensions } from "posthog-js/dist/extension-bundles"
import { watch, type Ref } from "vue"
import { clearPostHogStorage, posthogConsentAction, posthogOptions } from "../utils/analytics"
import type { ConsentState } from "../utils/consent"

export function initPostHog(key: string, host: string, consent: Readonly<Ref<ConsentState>>) {
  posthog.init(key, {
    ...posthogOptions({ host }),
    extensionClasses: {
      autocapture: AnalyticsExtensions.autocapture,
      historyAutocapture: AnalyticsExtensions.historyAutocapture,
    },
  })
  const syncConsentToPostHog = () => {
    const action = posthogConsentAction(consent.value, posthog.get_explicit_consent_status())
    if (action === "opt_in") posthog.opt_in_capturing({ captureEventName: false })
    if (action === "clear") {
      posthog.clear_opt_in_out_capturing()
      clearPostHogStorage()
    }
  }
  syncConsentToPostHog()
  watch(consent, syncConsentToPostHog)
  return (event: string, props?: Record<string, string>) => {
    posthog.capture(event, props)
  }
}
