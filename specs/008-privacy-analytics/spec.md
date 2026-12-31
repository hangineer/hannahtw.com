# 008 隱私權聲明、Cookie 同意與分析

- 版本：MVP
- 對應 PRD：F12、Cookie 同意橫幅、分析

## 目標
在尊重隱私的前提下記錄必要的使用數據，並清楚說明網站蒐集哪些資料。

## Clarifications

### Session 2026-12-11
- Q: 訪客同意 Cookie 前，網站可以在瀏覽器存哪些東西？ → A: 只允許兩項必要設定存在 `localStorage`：Cookie 同意選擇、深淺色主題；語系 Cookie 與 PostHog 都要同意後才寫入。
- Q: 訪客還沒按接受或拒絕時，PostHog 怎麼記錄？ → A: 視同拒絕：以無 Cookie 方式記錄瀏覽與事件（無地理位置），不寫入任何 Cookie；按「接受」後才改用 Cookie。

### Session 2026-12-28
- Q: PostHog 要開哪些自動記錄功能？ → A: 開自動擷取點擊；熱點圖、螢幕錄影關閉。
- Q: 同意選擇會不會過期、定期重新詢問？ → A: 不會過期，直到在「Cookie 設定」改掉或清除瀏覽器資料。
- Q: 瀏覽器開啟全域隱私控制（GPC）時怎麼處理？ → A: 視同拒絕。
- Q: 隱私權聲明要不要寫分析資料存放的區域？ → A: 要。
- Q: PostHog 用哪個方案、資料保存多久？ → A: 免費方案，事件保存 1 年；Cookie 保存 1 年。
- Q: 來信保存多久？ → A: 回覆後最多 1 年，可隨時要求提早刪除。

## 功能需求

### 隱私權聲明 `/privacy`（F12）
- FR-1：中英文各一份，五個項目各是一個 H2（括號內為中文／英文標題），說明：
  1. 蒐集哪些資料（`蒐集哪些資料`／`Information Collected`）：寫信給我時的 Email 與內容
  2. 用途（`用途`／`How It's Used`）：只用於回覆來信，不提供給第三方
  3. 保存期間與如何要求刪除（`保存期間與刪除`／`Retention and Deletion`）：來信在回覆後最多保存 1 年，可隨時要求提早刪除；PostHog 分析資料保存 1 年（免費方案）；PostHog Cookie 與語系 Cookie 保存 1 年
  4. 分析工具（`分析工具與 Cookie`／`Analytics and Cookies`）：同意後 PostHog 寫入的 Cookie（`ph_<專案金鑰>_posthog`、`__ph_opt_in_out_<專案金鑰>`）與只在這次瀏覽有效的工作階段儲存（`sessionStorage`）、記錄的資料（頁面瀏覽、點擊、大略地理位置）、如何撤回同意
     以及同意後用來記住語言選擇的語系 Cookie `hannahtw_lang`（保存一年，見 007 FR-7）
     與資料存放區域（PostHog 專案所在的美國或歐盟）
     另列出不需同意的必要設定：Cookie 同意選擇、深淺色主題（存在 `localStorage`，不含個人資料、不用於追蹤）
  5. 聯絡方式與最後更新日期（`聯絡方式`／`Contact`）
- FR-2：每頁頁尾都有隱私權聲明連結。

### Cookie 同意橫幅
- FR-3：自製元件 `CookieConsent.vue`，首次造訪時出現在畫面底部。
  - 所有頁面都會出現，包括 404、`/privacy`（列印時隱藏，FR-6a）。
  - 是一般的頁面區塊，不是對話框：不鎖焦點、不擋住頁面操作。
  - 顯示時頁面底部留出與橫幅同高的空間，捲到最底時頁尾不被蓋住。
  - 文字放 `locales/*.json`、跟著頁面語系；內容說明：用 PostHog 分析、接受後才使用 Cookie、拒絕不影響瀏覽，並附隱私權聲明連結。
- FR-4：「接受」與「拒絕」按鈕同樣顯眼：樣式、大小、顏色相同，文字對比 ≥ 4.5:1；附隱私權聲明連結。
- FR-5：選擇存在 `localStorage`（鍵 `hannahtw:consent`，值 `granted`／`denied`，不記錄時間、不會過期）；之後不再出現，直到在「Cookie 設定」（FR-6）改變或清除瀏覽器資料；已選擇的訪客在任何時候（包含頁面載入過程中）都不會看到橫幅。橫幅的「接受」「拒絕」分別呼叫 `useConsent().grant()`、`deny()` 寫入，不自己讀寫這個鍵（007 contracts §2）。
- FR-5a：`localStorage` 無法使用（例如瀏覽器封鎖儲存）時，選擇只在記憶體中有效（站內換頁仍保留）；重新整理或重新開啟網站後橫幅再出現，PostHog 照「未選擇」處理（無 Cookie）。
- FR-6：頁尾「Cookie 設定」可重新開啟橫幅並改變選擇。
- FR-6a：橫幅加上 `data-print-hide` 屬性，列印時隱藏（`base.css` 的全站列印規則處理，見 003 research R17）。
- FR-7：可只用鍵盤操作。從頁尾「Cookie 設定」打開時焦點移到「接受」；選擇後焦點回到「Cookie 設定」；首次造訪時不搶焦點。
- FR-7a：同意前（或拒絕後），網站只能在瀏覽器寫入兩項必要設定（`localStorage`）：Cookie 同意選擇、深淺色主題（001 FR-11）。其他 Cookie 與瀏覽器儲存（語系 Cookie、PostHog）一律要同意後才寫入；撤回同意時刪除。Nuxt 路由在 `sessionStorage` 記錄捲動位置的 `vue-router:scroll` 不含個資、只用來回到原本的位置，不在此限。
- FR-7b：瀏覽器開啟全域隱私控制（`navigator.globalPrivacyControl === true`）且訪客還沒選擇時，視同拒絕：不顯示橫幅、不寫入 `hannahtw:consent`；訪客仍可從頁尾「Cookie 設定」手動接受。

### 分析（PostHog）
- FR-8：以 `cookieless_mode: "on_reject"`、`opt_out_capturing_by_default: true` 初始化（未選擇＝拒絕，立即以無 Cookie 方式記錄）；需先在 PostHog 專案設定開啟無 Cookie 追蹤，否則無 Cookie 事件會被丟棄；由 Hannah 在 008 部署前確認。
- FR-8a：PostHog 自動記錄的功能只開三項（FR-10 的自訂事件另計）：頁面瀏覽、離開頁面（`$pageleave`，用來算停留時間）、自動擷取點擊（autocapture）。其他會額外蒐集資料的功能都關閉：熱點圖、螢幕錄影（session replay）、死點擊、狂點、錯誤擷取、效能指標、問卷。送到 PostHog 的任何內容（點擊元素的文字與網址、頁面網址）都不可含 Email 地址，出現時換成 `[email]`。
- FR-9：接受時呼叫 `posthog.opt_in_capturing()`；拒絕時不呼叫任何方法（`opt_out_capturing()` 會在 `localStorage` 寫入 PostHog 自己的鍵，違反 FR-7a），維持預設的拒絕狀態；已同意後改成拒絕時呼叫 `posthog.clear_opt_in_out_capturing()` 並刪除 PostHog 的 Cookie 與 `sessionStorage`。
- FR-9a：訪客還沒選擇（橫幅顯示中、或關掉頁面沒選）時，視同拒絕：以無 Cookie 方式記錄頁面瀏覽、自動擷取的點擊與 FR-10 的事件，不記錄地理位置，不寫入任何 Cookie 或 PostHog 的瀏覽器儲存（以頁面載入完成後瀏覽器裡留下的內容判斷；PostHog 啟動時寫入後立即刪除的測試鍵不算）；按「接受」後才改用 Cookie。
- FR-10：自訂事件：

| 事件 | 觸發時機 | 屬性 |
|---|---|---|
| `email_click` | 點擊頁尾、服務視窗的「寫信給我」或關於我頭部的 Email 連結 | `source`（footer、service_card、about）、`topic`（卡片 `id`，中英文版相同） |
| `service_open` | 點服務卡片、開啟服務視窗（002 FR-13） | `source`（home、about）、`topic`（卡片 `id`） |
| `career_form_click` | 點擊職涯諮詢視窗的「填表預約」 | `source`（home、about） |

頁尾以外的觸發點（`service_open`、服務視窗與關於我頭部的 `email_click`、`career_form_click`）由 002、003 的驗收標準涵蓋。

- FR-10a：PostHog 載入完成前發生的事件先保留，載入後再送出；PostHog 載入失敗或被擋（例如廣告封鎖擴充功能）時，網站功能照常運作，`track()` 不報錯、不重試。
- FR-11：首頁跳出率由 PostHog 網站分析計算，不另設事件。
- FR-12：送到 PostHog 的所有資料（自訂事件屬性、自動擷取的內容）不放訪客的姓名、Email 等可識別個人資料。

## 驗收標準
- **008-AC1** Then 頁尾有隱私權聲明連結；聲明頁中英文都有 FR-1 的五個 H2 標題。
- **008-AC2** Given 首次造訪，Then 出現 Cookie 橫幅。
- **008-AC3** When 選擇後重新整理，Then 橫幅不再出現。
- **008-AC4** Given 選擇「拒絕」並瀏覽數頁、切換主題與語系，Then 瀏覽器中沒有任何 Cookie，`localStorage` 只有 Cookie 同意選擇與主題兩項。
- **008-AC5** When 點頁尾「Cookie 設定」，Then 橫幅重新出現並可改變選擇；Given 已同意並記住 EN（007 FR-7），When 改成拒絕，Then 語系 Cookie、PostHog 的 Cookie 與 `sessionStorage` 都被刪除。
- **008-AC6** 只用鍵盤可完成接受或拒絕。
- **008-AC7** When 點擊頁尾 Email，Then 送出一次 `email_click`，`source: "footer"`。
- **008-AC8** Given 首次造訪且尚未選擇，When 瀏覽兩頁並點擊頁尾 Email，Then PostHog 收到頁面瀏覽與 `email_click` 事件，且事件帶無 Cookie 標記（`$cookieless_mode: true`）；瀏覽器中沒有任何 Cookie，`localStorage` 與 `sessionStorage` 都沒有 PostHog 的鍵（`sessionStorage` 只可有 FR-7a 的 `vue-router:scroll`）。
- **008-AC9** When 從瀏覽器列印任一頁，Then Cookie 橫幅不會出現（FR-6a）。
- **008-AC10** Given 瀏覽器開啟 GPC 且尚未選擇，Then 橫幅不出現、瀏覽器中沒有任何 Cookie；When 點頁尾「Cookie 設定」，Then 橫幅出現並可接受（FR-7b）。
- **008-AC11** When 按「接受」，Then 出現 `ph_<專案金鑰>_posthog` Cookie，之後送出的事件不再帶無 Cookie 標記（FR-9）。
- **008-AC12** When 點擊頁尾 Email，Then 送到 PostHog 的所有請求內容都不含 Email 地址（FR-8a、FR-12）。
