# 008 隱私權聲明、Cookie 同意與分析

- 版本：MVP
- 對應 PRD：F12、Cookie 同意橫幅、分析

## 目標
在尊重隱私的前提下記錄必要的使用數據，並清楚說明網站蒐集哪些資料。

## Clarifications

### Session 2026-12-11
- Q: 訪客同意 Cookie 前，網站可以在瀏覽器存哪些東西？ → A: 只允許兩項必要設定存在 `localStorage`：Cookie 同意選擇、深淺色主題；語系 Cookie 與 PostHog 都要同意後才寫入。
- Q: 訪客還沒按接受或拒絕時，PostHog 怎麼記錄？ → A: 視同拒絕：以無 Cookie 方式記錄瀏覽與事件（無地理位置），不寫入任何 Cookie；按「接受」後才改用 Cookie。

## 功能需求

### 隱私權聲明 `/privacy`（F12）
- FR-1：中英文各一份，說明：
  1. 蒐集哪些資料：寫信給我時的 Email 與內容
  2. 用途：只用於回覆來信，不提供給第三方
  3. 保存期間與如何要求刪除
  4. 分析工具：PostHog 使用的 Cookie、記錄的資料（含大略地理位置）、如何撤回同意
     以及同意後用來記住語言選擇的語系 Cookie `hannahtw_lang`（保存一年，見 007 FR-7）
     另列出不需同意的必要設定：Cookie 同意選擇、深淺色主題（存在 `localStorage`，不含個人資料、不用於追蹤）
  5. 聯絡方式與最後更新日期
- FR-2：每頁頁尾都有隱私權聲明連結。

### Cookie 同意橫幅
- FR-3：自製元件 `CookieConsent.vue`，首次造訪時出現在畫面底部。
- FR-4：「接受」與「拒絕」按鈕同樣顯眼；附隱私權聲明連結。
- FR-5：選擇存在 `localStorage`（鍵 `hannahtw:consent`，值 `granted`／`denied`）；之後不再出現。橫幅的「接受」「拒絕」分別呼叫 `useConsent().grant()`、`deny()` 寫入，不自己讀寫這個鍵（007 contracts §2）。
- FR-6：頁尾「Cookie 設定」可重新開啟橫幅並改變選擇。
- FR-6a：橫幅加上 `data-print-hide` 屬性，列印時隱藏（006 FR-6 的列印樣式會處理）。
- FR-7：可只用鍵盤操作，焦點順序合理。
- FR-7a：同意前（或拒絕後），網站只能在瀏覽器寫入兩項必要設定（`localStorage`）：Cookie 同意選擇、深淺色主題（001 FR-11）。其他 Cookie 與瀏覽器儲存（語系 Cookie、PostHog）一律要同意後才寫入；撤回同意時刪除。

### 分析（PostHog）
- FR-8：以 `cookieless_mode: "on_reject"` 初始化；需先在 PostHog 專案設定開啟無 Cookie 追蹤。
- FR-9：接受時呼叫 `posthog.opt_in_capturing()`，拒絕時呼叫 `posthog.opt_out_capturing()`。
- FR-9a：訪客還沒選擇（橫幅顯示中、或關掉頁面沒選）時，視同拒絕：以無 Cookie 方式記錄頁面瀏覽與 FR-10 的事件，不記錄地理位置，不寫入任何 Cookie 或 PostHog 的瀏覽器儲存；按「接受」後才改用 Cookie。（plan 階段需依 PostHog 文件確認 `cookieless_mode: "on_reject"` 在未選擇狀態的實際行為，必要時調整初始化方式。）
- FR-10：自訂事件：

| 事件 | 觸發時機 | 屬性 |
|---|---|---|
| `email_click` | 點擊頁尾、服務卡片或關於我頭部的 Email 連結 | `source`（footer、service_card、about）、`topic`（卡片 `id`，中英文版相同） |
| `career_form_click` | 點擊職涯諮詢卡片 | `source`（home、about） |

- FR-11：首頁跳出率由 PostHog 網站分析計算，不另設事件。
- FR-12：事件屬性不放姓名、Email 等可識別個人的資料。

## 驗收標準
- **008-AC1** Then 頁尾有隱私權聲明連結；聲明頁中英文都包含 FR-1 的五個項目。
- **008-AC2** Given 首次造訪，Then 出現 Cookie 橫幅。
- **008-AC3** When 選擇後重新整理，Then 橫幅不再出現。
- **008-AC4** Given 選擇「拒絕」並瀏覽數頁、切換主題與語系，Then 瀏覽器中沒有任何 Cookie，`localStorage` 只有 Cookie 同意選擇與主題兩項。
- **008-AC5** When 點頁尾「Cookie 設定」，Then 橫幅重新出現並可改變選擇；Given 已同意並記住 EN（007 FR-7），When 改成拒絕，Then 語系 Cookie 被刪除。
- **008-AC6** 只用鍵盤可完成接受或拒絕。
- **008-AC7** When 點擊頁尾 Email，Then 送出一次 `email_click`，`source: "footer"`。
- **008-AC8** Given 首次造訪且尚未選擇，When 瀏覽兩頁並點擊頁尾 Email，Then PostHog 收到頁面瀏覽與 `email_click` 事件，瀏覽器中沒有任何 Cookie。
- **008-AC9** When 從瀏覽器列印任一頁，Then Cookie 橫幅不會出現（FR-6a）。
