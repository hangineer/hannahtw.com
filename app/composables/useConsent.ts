// 介面由 001 定義（contracts §5）；Cookie 同意橫幅由 008 實作。
export function useConsent() {
  function reopen(): void {
    // 008 實作：重新開啟 Cookie 同意橫幅
  }
  return { reopen }
}
