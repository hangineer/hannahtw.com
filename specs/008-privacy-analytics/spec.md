# 008 隱私權聲明、Cookie 同意與分析

- 版本：MVP
- 對應 PRD：F12、Cookie 同意橫幅、分析

## 目標
在尊重隱私的前提下記錄必要的使用數據，並清楚說明網站蒐集哪些資料。

## 功能需求

### 隱私權聲明 `/privacy`（F12）
- FR-1：中英文各一份，說明：
  1. 蒐集哪些資料：寫信給我時的 Email 與內容
  2. 用途：只用於回覆來信，不提供給第三方
  3. 保存期間與如何要求刪除
  4. 分析工具：PostHog 使用的 Cookie、記錄的資料（含大略地理位置）、如何撤回同意
  5. 聯絡方式與最後更新日期
- FR-2：每頁頁尾都有隱私權聲明連結。

### Cookie 同意橫幅
- FR-3：自製元件 `CookieConsent.vue`，首次造訪時出現在畫面底部。
- FR-4：「接受」與「拒絕」按鈕同樣顯眼；附隱私權聲明連結。
- FR-5：選擇存在 `localStorage`；之後不再出現。
- FR-6：頁尾「Cookie 設定」可重新開啟橫幅並改變選擇。
- FR-7：可只用鍵盤操作，焦點順序合理。

### 分析（PostHog）
- FR-8：以 `cookieless_mode: "on_reject"` 初始化；需先在 PostHog 專案設定開啟無 Cookie 追蹤。
- FR-9：接受時呼叫 `posthog.opt_in_capturing()`，拒絕時呼叫 `posthog.opt_out_capturing()`。
- FR-10：自訂事件：

| 事件 | 觸發時機 | 屬性 |
|---|---|---|
| `resume_download` | 點擊下載 PDF 履歷 | `lang`（zh、en）、`source`（home、resume） |
| `email_click` | 點擊頁尾或服務卡片的 Email 連結 | `source`（footer、service_card）、`topic`（卡片名稱） |
| `career_form_click` | 點擊職涯諮詢卡片 | `source`（home、about） |

- FR-11：首頁跳出率由 PostHog 網站分析計算，不另設事件。
- FR-12：事件屬性不放姓名、Email 等可識別個人的資料。

## 驗收標準
- **F12-AC1** Then 頁尾有隱私權聲明連結；聲明頁中英文都包含 FR-1 的五個項目。
- **COOKIE-AC1** Given 首次造訪，Then 出現 Cookie 橫幅。
- **COOKIE-AC2** When 選擇後重新整理，Then 橫幅不再出現。
- **COOKIE-AC3** Given 選擇「拒絕」，Then 瀏覽器中沒有 PostHog 的 Cookie。
- **COOKIE-AC4** When 點頁尾「Cookie 設定」，Then 橫幅重新出現並可改變選擇。
- **COOKIE-AC5** 只用鍵盤可完成接受或拒絕。
- **ANALYTICS-AC1** When 點擊頁尾 Email，Then 送出一次 `email_click`，`source: "footer"`。
