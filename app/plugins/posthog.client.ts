export default defineNuxtPlugin(() => {
  const { posthogKey, posthogHost } = useRuntimeConfig().public
  if (!posthogKey) return
  startQueueingEvents()
  const { consent } = useConsent()

  onNuxtReady(async () => {
    try {
      const { initPostHog } = await import("../analytics/posthog")
      connectAnalytics(initPostHog(posthogKey, posthogHost, consent))
    } catch {
      disconnectAnalytics() // spec FR-10a：載入失敗不影響網站
    }
  })
})
