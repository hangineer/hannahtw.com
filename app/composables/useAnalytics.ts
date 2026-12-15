// 介面由 001 定義（contracts §5）；PostHog 初始化與同意狀態控制由 008 實作。
// 008 完成前，track() 不送出任何資料。
// 每次呼叫都會在瀏覽器觸發一個 hannahtw:track 事件，讓測試可以確認事件有送、內容正確。
// 這個事件只在瀏覽器內部，不會送到任何伺服器，也不含個資。
export function useAnalytics() {
  function track(event: string, props?: Record<string, string>): void {
    if (import.meta.server) return
    window.dispatchEvent(new CustomEvent("hannahtw:track", { detail: { event, props } }))
    // 008 實作：送到 PostHog
  }
  return { track }
}
