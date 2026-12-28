// 同意 Cookie 後才記住語系。
// 啟動時從 localStorage 讀入同意狀態；之後狀態改變時（008 的橫幅按接受、拒絕或撤回），
// 接受就記住目前頁面的語系，拒絕就刪除語系 Cookie。
import {
  clearLocaleCookie,
  consentChangeAction,
  localeCookie,
  readConsent,
  type SiteLocale,
} from "../utils/localeMemory"

export default defineNuxtPlugin((nuxtApp) => {
  // 封鎖儲存的瀏覽器（例如 Safari 封鎖所有 Cookie）連讀取 window.localStorage 都會丟錯，
  // 所以在 readConsent 的 try 裡面才去讀，失敗時當作 unset
  const storage = { getItem: (key: string) => window.localStorage.getItem(key) }
  const state = useState("consent", () => readConsent(storage))
  state.value = readConsent(storage)

  watch(state, (next, prev) => {
    const action = consentChangeAction(prev, next)
    if (action === "write") {
      document.cookie = localeCookie(nuxtApp.$i18n.locale.value as SiteLocale)
    } else if (action === "clear") {
      document.cookie = clearLocaleCookie()
    }
  })
})
