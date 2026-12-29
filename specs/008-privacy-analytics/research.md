# 研究紀錄：008 隱私權聲明、Cookie 同意與分析

已在 001／007 完成、這裡直接沿用：頁尾的隱私權聲明連結與「Cookie 設定」按鈕（001 FR-8）、`useAnalytics().track()` 介面與 `hannahtw:track` 測試事件（001 contracts §5）、`useConsent()` 的 `state`／`grant()`／`deny()` 與語系 Cookie 的寫入刪除（007 research R2、R3）。

PostHog 的行為以 posthog-js 1.467.13（2026-12-24）的原始碼與 posthog.com 文件查證；下文的檔案路徑是 `PostHog/posthog-js` repo 的 `packages/browser/`。

## R1. PostHog 的同意狀態對應（FR-8、FR-9、FR-9a）

- **決定**：`cookieless_mode: "on_reject"` + `opt_out_capturing_by_default: true`；網站的 `hannahtw:consent` 是唯一的同意紀錄，PostHog 不另外存。

| 網站狀態 | 對 PostHog 做的事 | PostHog 的行為 |
|---|---|---|
| `unset` | 不呼叫任何方法 | 預設拒絕 → 無 Cookie 模式：立即記錄，`distinct_id` 為 `$posthog_cookieless`，不寫 Cookie／`localStorage`／`sessionStorage`，伺服器端不做 GeoIP |
| `denied` | 同上 | 同上 |
| `unset`／`denied` → `granted` | `opt_in_capturing({ captureEventName: false })` | 開始用 Cookie（`ph_<token>_posthog`）與 `sessionStorage`，記錄地理位置 |
| `granted` → `denied`（撤回） | `clear_opt_in_out_capturing()`，再刪除 `ph_`、`__ph_` 開頭的 Cookie 與 `sessionStorage` 的 `ph_` 鍵 | 回到預設拒絕 → 無 Cookie 模式 |
| 每次載入：網站不是 `granted`，但 PostHog 自己記得 `granted`（殘留） | `clear_opt_in_out_capturing()` | 同撤回 |

- **理由**：
  - 只用 `on_reject` 時，未選擇狀態 `is_capturing()` 為 false，什麼都不送，達不到 FR-9a。
  - `opt_out_capturing()` 會在 `localStorage` 寫入 `__ph_opt_in_out_<token>` 與 `_out_at` 兩個鍵（`opt_out_capturing_persistence_type` 預設 `localStorage`），違反 008-AC4；所以拒絕時不呼叫它，spec FR-9 已改。
  - 無 Cookie 事件在進入 PostHog 時就先移除 IP，不會有 GeoIP（posthog.com `docs/privacy/data-collection`），不必另外設 `$geoip_disable`。`ip: false` 選項已無作用。
- **注意**：
  - PostHog 文件不建議這個組合，因為它在同意前就記錄；但這正是 clarify 決定的「未選擇視同拒絕」，而且無 Cookie 模式不寫儲存、不記 GeoIP。
  - 需要在 PostHog 專案設定開啟「Enable cookieless tracking」，否則無 Cookie 事件會被丟棄（quickstart §5 列為上線前檢查）。
  - PostHog 啟動時會短暫寫入再刪除測試用的鍵（`__mplssupport__`、`__support__`、`__ph_cookie_support_*`）。008-AC4 檢查的是最後的儲存內容，不受影響。
  - 撤回時 `sessionStorage` 殘留是否清乾淨未查證，所以自己刪除 `ph_` 開頭的鍵；E2E 008-AC5 驗證。
- **考慮過**：
  - `persistence: "memory"`，接受後 `set_config()` 改成 Cookie：沒有無 Cookie 的雜湊識別，同一訪客的頁面瀏覽無法串成工作階段，跳出率（FR-11）不準。
  - 拒絕時呼叫 `opt_out_capturing()` 並把它的持久化改成 Cookie：還是會寫 Cookie，違反 FR-7a。

## R2. 同意後的儲存位置

- **決定**：`persistence: "cookie"`、`opt_out_capturing_persistence_type: "cookie"`。同意後 PostHog 只寫 Cookie（加上 `sessionStorage` 的工作階段鍵），`localStorage` 永遠只有網站自己的兩個鍵。
- **理由**：spec 與隱私權聲明都說「同意後用 Cookie」；只有一種儲存位置，聲明好寫，撤回時要刪的東西也只有 Cookie 與 `sessionStorage`。
- **考慮過**：預設的 `localStorage+cookie`：撤回時還要清 `localStorage`，聲明也要多列一項。

## R3. 自動擷取與 Email 遮蔽（FR-8a、FR-12）

- **決定**：
  1. `autocapture: { dom_event_allowlist: ["click"] }`，只擷取點擊。
  2. 三個 `mailto:` 連結（頁尾、服務卡片、關於我頭部）加上 `class="ph-sensitive"`：點擊仍會記錄，但不記 `href`、文字與屬性。
  3. `before_send` 再把 `$el_text`、`$elements_chain`、`$elements[*]`、`$current_url` 裡像 Email 的字串換成 `[email]`。這個函式寫成純函式 `scrubEmails()`，Vitest 測。
- **理由**：autocapture 預設會記錄 `<a>` 的 `href`（`attr__href`）與文字，只過濾像信用卡號的值，不會辨識 Email（`browser-common/src/utils/autocapture-utils.ts`）。`ph-sensitive` 擋住已知的連結；`before_send` 擋住之後新增、忘了加 class 的地方。
- **考慮過**：
  - `ph-no-capture`：點擊整個不記錄，但 Email 點擊本來就有 `email_click` 事件，兩者擇一也可；選 `ph-sensitive` 保留自動擷取的完整性。
  - `element_attribute_ignorelist: ["href"]`：所有連結都不記 `href`，但畫面上的 Email 文字還是會被記錄。
  - `mask_all_text`：所有按鈕、連結的文字都看不到，autocapture 失去意義。
- **注意**：`ph-sensitive` 只在原始碼確認，文件沒寫；以 Vitest 測 `scrubEmails()`、E2E 檢查送出的請求內容不含 Email（008-AC8 一併檢查）作為保證。

## R4. 關閉的功能（FR-8a）

- **決定**：
  - `capture_heatmaps: false`、`disable_session_recording: true`、`capture_dead_clicks: false`、`rageclick: false`
  - `capture_exceptions: false`、`capture_performance: false`、`disable_surveys: true`、`disable_conversations: true`、`disable_product_tours: true`
  - `disable_external_dependency_loading: true`：不從 PostHog 下載任何額外腳本
  - `advanced_disable_flags: true`：不打 `/flags`、`/config`；autocapture 只依前端設定
  - `person_profiles: "identified_only"`：網站不呼叫 `identify()`，不建立個人檔案
  - 保留 `capture_pageleave`（預設）：網站分析要用它算停留時間，不寫儲存
- **理由**：熱點圖、錄影即使前端關閉，專案設定也可能透過遠端設定打開；關掉遠端設定與外部腳本，行為完全由程式碼決定，隱私權聲明不會跟實際不符。

## R5. 載入方式與 JS 大小（憲章 III）

- **決定**：
  - 用 slim 版 `posthog-js/dist/module.slim`，只加 `AnalyticsExtensions.autocapture` 與 `historyAutocapture`（`posthog-js/dist/extension-bundles`），約 76 KB（gzip，估計值）；完整版約 119 KB。
  - client plugin 在 `onNuxtReady()` 之後才動態 `import()` 一個設定模組（`app/analytics/posthog.ts`），不在首次繪製的關鍵路徑上。
  - `defaults: "2026-08-30"`，固定日期；`capture_pageview: "history_change"` 記錄站內換頁。slim 版沒加 `historyAutocapture` 只會記到第一頁，Vitest 檢查設定有這一項。
  - 沒設定 `NUXT_PUBLIC_POSTHOG_KEY`（本機開發）時完全不載入。
- **理由**：首頁 JS 上限 150 KB（gzip，lighthouserc 的 `resource-summary:script:size`）；完整版幾乎吃光預算。動態載入不影響 LCP，但 Lighthouse 仍會算進腳本總量。
- **結果（2026-12-28）**：實際量到 PostHog chunk 73,935 bytes，首頁加上後超過 150 KB 約 72 KB，網站本身只能再減 10～15 KB。Hannah 選擇修改憲章 III（4.0.0）：延遲載入的分析程式不算在 150 KB 內，另設上限 80 KB，由 E2E 測試檢查（R7）。
- **補充（2026-12-29）**：US3 的啟動 plugin 與事件佇列讓首頁超出 161 bytes。改讓瀏覽器端載入預先編譯的翻譯並拿掉 vue-i18n 的訊息編譯器（tasks T004），首頁降到 151,804 bytes。

## R6. `track()` 在 PostHog 載入前的事件（FR-10）

- **決定**：`useAnalytics().track()` 照舊先觸發 `hannahtw:track`；PostHog 還沒載入時把事件放進佇列，載入完成後依序送出。沒有金鑰時不排隊、不送出。
- **理由**：PostHog 在 `onNuxtReady()` 之後才載入，訪客很快點 Email 時事件不能遺失（008-AC8）。

## R7. 測試與 Lighthouse 環境的 PostHog

- **決定**（2026-12-28 依憲章 4.0.0 修改）：
  - `playwright.config.ts` 的建置指令帶入 `NUXT_PUBLIC_POSTHOG_KEY=phc_e2e`、`NUXT_PUBLIC_POSTHOG_HOST=https://e2e-posthog.invalid`；Playwright 用 `page.route()` 攔截並回 200，從請求內容檢查事件（008-AC7、AC8、AC11、AC12）。
  - E2E 另有一個測試：建置輸出裡 PostHog 的 chunk ≤ 80 KB（gzip）。
  - Lighthouse 用不含金鑰的建置（PostHog 完全不載入），量網站本身的 160 KB（憲章 5.0.0）；CI 的 Lighthouse 那一步本來就沒有金鑰。
- **理由**：不送資料到真的 PostHog，又能驗證實際送出的內容；兩個上限各自量測，互不干擾。

## R8. Cookie 同意橫幅（FR-3～FR-7）

- **決定**：
  - `app/components/CookieConsent.vue`，放在 `layouts/default.vue` 與 `app/error.vue` 的最後（DOM 順序與畫面位置一致：在最底下）。404 頁不套 layout、自己放頁尾，不放的話在 404 按「Cookie 設定」會沒有反應。
  - 橫幅顯示時，`base.css` 在 `body` 加上比橫幅高的 `padding-bottom`（手機 12rem、桌機 6rem），捲到最底時頁尾不被蓋住。橫幅的樣式也寫在 `base.css`，不用 Tailwind class：class 字串會打包進首頁 JS，用 Tailwind 時首頁超過 150 KB。
  - 橫幅一律輸出在 HTML 裡，顯示由 `<html data-consent-banner="show">` 與 CSS 控制：head 的 inline script（`CONSENT_INLINE_SCRIPT`，同主題的做法）在繪製前讀 `localStorage` 與 GPC 決定，掛載後由元件依同意狀態同步。已選擇的訪客不會看到閃爍，首次造訪的橫幅也跟頁面一起出現。
    - 2026-12-28 改：原本是掛載後才插入，Lighthouse 量到橫幅成為手機的 LCP 元素，`/blog`、`/privacy` 效能掉到 92～94。橫幅固定在畫面底部（`position: fixed`），不推擠版面，不影響 CLS。
  - 顯示條件：（`state === "unset"` 且 `navigator.globalPrivacyControl !== true`）或 `reopen()` 打開過。GPC 開啟時視同拒絕（FR-7b），但不寫入 `hannahtw:consent`，訪客之後從頁尾手動接受仍然有效。只看 GPC，不看已被瀏覽器淘汰的 Do Not Track。
  - 用 `role="region"` 加 `aria-label`，不是對話框，不鎖焦點，也不擋住頁面操作。
  - 「接受」「拒絕」同樣的按鈕樣式（FR-4）；選擇後橫幅關閉。
  - 從頁尾「Cookie 設定」打開時，焦點移到橫幅的第一個按鈕；選擇後焦點回到「Cookie 設定」按鈕。首次造訪時不搶焦點。
  - 加 `data-print-hide`（FR-6a）。
- **理由**：橫幅不阻擋閱讀，用非強制的區塊比對話框合適；憲章 II 要求用 Reka UI 的是對話框、選單這類有複雜無障礙行為的元件，這裡只有兩個按鈕和一個連結。
- **考慮過**：Reka UI `Dialog`（非 modal）：會加上對話框語意，螢幕閱讀器會把它當成要先處理的視窗，不符合「不阻擋」。

## R9. 隱私權聲明頁（FR-1）

- **決定**：
  - 內容放 `content/zh/privacy.md`、`content/en/privacy.md`（新的 `privacy_zh`／`privacy_en` collection），front matter 有 `updatedAt`（最後更新日期）。
  - 五個項目各是一個 H2；content-validate 檢查兩個語系都有這五個 H2，缺少就建置失敗（沿用 005-AC12「缺少段落」的做法）。
  - `app/pages/privacy.vue` 取代 001 的暫時頁面，用 `<ContentRenderer>` 顯示，頁面最後顯示最後更新日期。
  - `/privacy`、`/en/privacy` 加入 lighthouserc 與 a11y 的網址清單。
- **理由**：憲章 VI，聲明的文字是內容不是程式；用建置檢查保證 008-AC1 的五個項目不會被改掉。
