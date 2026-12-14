// 介面由 001 定義（contracts §5）；PostHog 初始化與同意狀態控制由 008 實作。
// 008 完成前，track() 不送出任何資料。
export function useAnalytics() {
  function track(_event: string, _props?: Record<string, string>): void {
    // 008 實作
  }
  return { track }
}
