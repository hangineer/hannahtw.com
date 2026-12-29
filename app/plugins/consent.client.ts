// 啟動時從 localStorage 讀入 Cookie 同意狀態（伺服器端一律是 unset）。
import { readConsent } from "../utils/consent"

export default defineNuxtPlugin(() => {
  // 封鎖儲存的瀏覽器（例如 Safari 封鎖所有 Cookie）讀取 window.localStorage 會丟錯，
  // 所以在 readConsent 的 try 裡面才去讀，失敗時當作 unset
  const storage = { getItem: (key: string) => window.localStorage.getItem(key) }
  useState("consent", () => readConsent(storage)).value = readConsent(storage)
})
