# 介面約定：007 多語系

## 1. 網址與 head

- 中文無前綴、英文 `/en` 前綴；同一頁兩個語系只差前綴（`/resume` ↔ `/en/resume`、`/blog/<slug>` ↔ `/en/blog/<slug>`）。
- 每頁（404 除外）輸出：`<html lang="zh-TW|en">`、兩個語系的 `<link rel="alternate" hreflang>`、`hreflang="x-default"`（指向中文）、`<link rel="canonical">`，皆為 `https://hannahtw.com` 開頭的完整網址（001 contracts §1）。
- 例外：`/blog/page/N` 在另一語系沒有第 N 頁時，另一語系的 hreflang 指向該語系的 `/blog`（research R6）。

## 2. `useConsent()`（擴充 001 contracts §5）

```ts
type ConsentState = "unset" | "granted" | "denied"
useConsent(): {
  consent: Readonly<Ref<ConsentState>> // 007 實作；SSR 時為 "unset"，client 啟動時讀 localStorage
  grant(): void                        // 007 實作；接受，寫 localStorage["hannahtw:consent"] = "granted"
  deny(): void                         // 007 實作；拒絕或撤回，寫 "denied"
  isBannerReopened: Readonly<Ref<boolean>> // 008 實作；從頁尾「Cookie 設定」重新打開、還沒選擇時為 true，只存在記憶體
  reopenBanner(): void                 // 008 實作；把 isBannerReopened 設成 true，重新開啟橫幅
}
```

008 的橫幅「接受」呼叫 `grant()`、「拒絕」呼叫 `deny()`，不自己讀寫 `hannahtw:consent`；PostHog 依 `consent` 切換（008 contracts §3、§4）。

## 3. 語系選單（LocaleSwitcher，001 已有）

- 用 Reka UI DropdownMenu，可只用鍵盤開啟、選擇、按 Esc 關閉（憲章 II）。
- 觸發按鈕顯示「中」或「EN」，`aria-label` 為「切換語系」（`nav.language`）。
- 每個選項都有對應語系的 `lang` 屬性（`zh-TW`／`en`），讓螢幕報讀器用正確的語言念。
- 選項連到另一語系的同一頁（或 §1 的例外頁）；點選時，若 `consent === "granted"` 寫入語系 Cookie。

## 4. 根路徑跳轉

- 只有整頁載入 `/` 時判斷（data-model「RootRedirect」），用 `location.replace`，不留在瀏覽紀錄。
- 其他網址、站內導航一律不跳轉。

## 5. 建置錯誤訊息

- 內容缺另一語系：`content/en/blog/a.md：缺少（content/zh/blog/a.md 已存在）`。
- yml 缺語言欄位：`data/resume.yml work[0].role.en：缺少英文`。
- 所有錯誤一次列出（沿用 content-validate、site-data 的格式）。
