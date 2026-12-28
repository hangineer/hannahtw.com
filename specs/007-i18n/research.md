# 研究紀錄：007 多語系

已在 001 完成、這裡只補驗收測試的項目：`@nuxtjs/i18n` 路由（`prefix_except_default`）、`<html lang>`／hreflang／canonical（001 research R6、R6a）、語系切換元件 `LocaleSwitcher.vue`、`data/*.yml` 的 `zh`／`en` 欄位檢查（002 起的 site-data 模組）。

## R1. 根路徑 `/` 的瀏覽器語言偵測（FR-6）

- **決定**：只在中文首頁（`/`）的 HTML `<head>` 放一段 inline script，在畫面繪製前判斷要不要 `location.replace('/en')`：
  1. User-Agent 符合爬蟲（`/bot|crawl|spider|slurp|lighthouse/i`）→ 不跳轉。
  2. 有語系 Cookie（R2）→ 值是 `en` 就跳，`zh-TW` 就留下。
  3. 沒有 Cookie → 依序看 `navigator.languages`，第一個以 `zh` 或 `en` 開頭的項目是 `en` 就跳；都沒有就留在中文。
  4. 跳轉時保留查詢字串與 hash。
- 判斷邏輯寫成純函式 `rootRedirectTarget()`（`app/utils/localeMemory.ts`），inline script 由它 `toString()` 組成，Vitest 測的就是實際執行的程式。
- 只在**整頁載入**時執行；站內用 NuxtLink 回首頁（例如在中文頁點 logo、從 EN 切回「中」）不跳轉，所以訪客手動切回中文不會被彈回英文。
- **理由**：網站是 Cloudflare Workers 靜態資源，沒有伺服器端程式可看 `Accept-Language`（憲章 VIII 不自架後端）；放在 head 最前面可避免先閃出中文首頁。爬蟲多以英文環境抓取，不排除的話 Google 會索引不到中文首頁。
- **考慮過**：`@nuxtjs/i18n` 的 `detectBrowserLanguage`（`redirectOn: 'root'`）：`useCookie` 不能依同意狀態開關（001 R6 已查證）。Worker 腳本依 `Accept-Language` 302：要新增伺服器端程式，違反 VIII。

## R2. 語系 Cookie（FR-7）

- **決定**：名稱 `hannahtw_lang`，值 `zh-TW` 或 `en`，`Path=/; Max-Age=31536000; SameSite=Lax; Secure`。
  - **寫入時機**：同意狀態為 `granted` 時，(a) 訪客在語系選單點選語言；(b) 訪客按下「接受」的那一刻，寫入目前頁面的語系。
  - **刪除時機**：同意狀態變成 `denied`（拒絕或撤回）。
  - 未選擇或拒絕時，選語言不寫入任何東西（008 FR-7a、storage.spec 已驗證）。
- 寫入放在 `LocaleSwitcher` 的點選事件（明確的「選擇」），不監聽路由變化：開啟別人分享的 `/en/blog/xxx` 不算選擇。
- 同意狀態的變化由 client plugin `app/plugins/locale-memory.client.ts` 監聽，負責 (b) 與刪除。
- **理由**：Cookie 而非 `localStorage`，沿用 spec 用語；head script 讀 `document.cookie` 一樣同步、不閃爍。`Secure` 在 `http://localhost`（wrangler、Playwright）Chrome 也接受。

## R3. 同意狀態介面（與 008 的分工）

- **決定**：擴充 001 定義的 `useConsent()`（contracts/ui-contract.md §2）：
  - `state`：`'unset' | 'granted' | 'denied'`，存在 `localStorage` 的 `hannahtw:consent`（沿用 `hannahtw:theme` 命名）。
  - `grant()`／`deny()`：寫入 `localStorage`（`granted`／`denied`）並更新 `state`，對應橫幅的「接受」「拒絕」。
  - `reopen()`：維持 no-op，008 實作橫幅。
- 007 實作 `state`、`grant`、`deny`；008 只做橫幅 UI、PostHog，並呼叫 `grant()`／`deny()`。
- **理由**：007-AC6 需要同意狀態才能測；008 還沒做。E2E 用 `page.addInitScript` 預先寫入 `hannahtw:consent`，不依賴橫幅。
- 撤回同意時刪除 Cookie 的行為，008 之前沒有 UI 可以觸發，用 Vitest 測 plugin 的邏輯；008 完成後由 008-AC5 一併覆蓋。

## R4. 內容成對檢查（FR-5、FR-4a）

- **決定**：擴充 `modules/content-validate.ts` 的 `validateContent()`，在既有逐檔檢查之後比對 `blog/`、`projects/` 兩個語系資料夾的檔名：
  - 一邊有、另一邊沒有 → 錯誤 `content/en/blog/a.md：缺少（content/zh/blog/a.md 已存在）`。
  - 例外：存在的那一邊是 `draft: true`，或有 `external` → 不檢查。
  - `about.md` 已經是兩邊必填，不變。
- E2E 建置（`E2E_FIXTURES=1`）同樣檢查，測試環境才會跟正式環境一致。所以要補 `tests/fixtures/content/en/blog/` 的 post-d～post-l（9 篇）；依賴「英文只有 2 篇」的既有測試（002-AC10、003 最新文章數）要改寫（見 plan「影響既有功能」）。
- **考慮過**：fixture 模式略過成對檢查：改動少，但 E2E 測到的網站跟正式網站規則不同，007-AC4 也需要成對的測試資料。

## R5. `data/*.yml` 缺語言欄位的錯誤路徑（FR-4b）

- **決定**：site-data 與 profile-schema 的 `checkLocalized()` 改為分別回報缺少的那一邊：`data/resume.yml work[0].role.en：缺少英文`；兩邊都缺就各報一筆。字數上限檢查不變。
- **現況**：所有被網站讀取的 yml 已經檢查 `zh`／`en` 都要有，只是訊息是 `work[0].role：需要 zh 與 en`，沒指出是哪一邊。
- `data/portfolio.yml` 目前沒有任何程式讀取，不在檢查範圍；之後有功能使用時，照同一規則加進 site-data。

## R6. 部落格分頁的語系切換與 hreflang（FR-2、FR-3）

- **問題**：外部文章與草稿不成對，兩個語系的文章數可能不同，`/blog/page/2` 對應的 `/en/blog/page/2` 可能不存在（例如中文 11 篇 → 2 頁，英文 10 篇 → 1 頁）。
- **決定**：分頁頁面算出另一語系的總頁數；對應頁不存在時，語系選單與 hreflang 都改指向另一語系的列表第一頁（`/en/blog`）。透過 `@nuxtjs/i18n` 的 `useSetI18nParams` 做不到換路徑，所以新增 composable `useAlternatePath()`：頁面設定覆寫路徑，layout 的 hreflang 與 `LocaleSwitcher` 都先看它。
- sitemap 的 alternate 連結也要一致：實作時檢查 `@nuxtjs/sitemap` 產生的 `/blog/page/N` alternate，若指向不存在的頁面，在 sitemap 設定中排除分頁頁面的 alternate。**驗證方式**：建置後 sitemap 中的每個網址都存在於 `.output/public`。E2E 測試資料兩語系都是 2 頁，頁數不同的情況用 `alternateListPath()` 的單元測試涵蓋。
- **考慮過**：hreflang 照預設指向不存在的頁面：搜尋引擎會回報錯誤，007-AC2 也要求指向有效頁面。

## R7. 測試與 Lighthouse 的瀏覽器語言

- **決定**：
  - `playwright.config.ts` 全域設 `locale: "zh-TW"`；Playwright 預設 `en-US`，不設的話既有測試開 `/` 會被導到 `/en`。007-AC5 用 `test.use({ locale: "en-US" })`。
  - `lighthouserc.json` 的 `collect.settings` 加 `chromeFlags: "--lang=zh-TW"`，不依賴 Lighthouse 的 User-Agent 是否含 `lighthouse`。
- **理由**：憲章 III 要求每頁都測；`/` 被導走的話，量到的是 `/en`。
