// 同意 Cookie 後才記住語系（007 FR-7）：同意狀態改變時（008 的橫幅按接受、拒絕或撤回），
// 接受就記住目前頁面的語系，拒絕就刪除語系 Cookie。同意狀態由 consent.client.ts 先讀入。
import {
  buildExpiredLocaleCookie,
  buildLocaleCookie,
  localeCookieActionOnConsentChange,
  type SiteLocale,
} from "../utils/localeMemory"

export default defineNuxtPlugin((nuxtApp) => {
  const { consent } = useConsent()
  watch(consent, (next, prev) => {
    const action = localeCookieActionOnConsentChange(prev, next)
    if (action === "remember") {
      document.cookie = buildLocaleCookie(nuxtApp.$i18n.locale.value as SiteLocale)
    } else if (action === "forget") {
      document.cookie = buildExpiredLocaleCookie()
    }
  })
})
