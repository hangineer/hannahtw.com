# 介面約定：007 多語系

## 1. 網址與 head

- 中文無前綴、英文 `/en` 前綴；同一頁兩個語系只差前綴（`/about` ↔ `/en/about`、`/blog/<slug>` ↔ `/en/blog/<slug>`）。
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

## 3. 語系開關（LocaleSwitcher）

- 外觀像開關：圓角膠囊裡並排「中」「EN」兩格，目前語系那格用 accent 底色亮起；顏色只用 tokens。
- 整個開關是一個連結（`<a>`），點一下就到另一語系的同一頁（或 §1 的例外頁）；可用 Tab 聚焦、Enter 切換（憲章 II）。
- 連結名稱是畫面上的「中」「EN」加上 sr-only 的 `nav.language`（「切換到 English」／「Switch to 中文」），不用 `aria-label`，讓名稱包含看得到的文字（WCAG 2.5.3）。連結加 `hreflang`（`zh-TW`／`en`）。
- 點選時，若 `consent === "granted"` 寫入語系 Cookie（FR-7）。

## 4. 根路徑跳轉

- 只有整頁載入 `/` 時判斷（data-model「RootRedirect」），用 `location.replace`，不留在瀏覽紀錄。
- 其他網址、站內導航一律不跳轉。

## 5. 建置錯誤訊息

- 內容缺另一語系：`content/en/blog/a.md：缺少（content/zh/blog/a.md 已存在）`。
- yml 缺語言欄位：`data/resume.yml work[0].role.en：缺少英文`。
- 所有錯誤一次列出（沿用 content-validate、site-data 的格式）。
