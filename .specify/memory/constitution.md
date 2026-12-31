# hannahtw.com 專案憲章（Constitution）

> 這份文件是所有 spec、plan、tasks 與實作都必須遵守的原則。
> AI 代理或人類開發者在任何階段發現衝突時，以本文件為準；要改原則，先改這份文件並寫下原因。

版本：6.0.0 · 制定日期：2026-12-10 · 擁有者：Hannah

---

## 1. 網站定位

- hannahtw.com 是 Hannah 的**個人數位家園**：文章、作品與生活紀錄放在一起，讓人認識完整的她。
- 經歷是關於我的其中一個區塊，**不是網站主角**；不放數字亮點、不放醒目的推銷按鈕、不公開價格。
- 語氣是第一人稱、像跟朋友打招呼，而不是行銷文案。

## 2. 不可妥協的原則

### I. 規格優先（Spec First）
- 每個功能都先有 `specs/NNN-*/spec.md`，再有 plan、tasks、程式碼。
- 需求變更時**先改 spec，再改程式**；程式與 spec 不一致時，視為 bug。
- spec 裡不能留「待確認」進入實作；有未決事項就先停下來問。

### II. 無障礙（Accessibility）
- 符合 **WCAG 2.1 AA**；文字對比 ≥ 4.5:1（深淺色主題都要）。
- 全站可只用鍵盤操作，且有可見的焦點樣式。
- 所有圖片有替代文字；裝飾性圖片用 `alt=""`。
- 尊重 `prefers-reduced-motion`：輪播、動畫在使用者要求時停止。
- 互動元件（選單、對話框、下拉、Tooltip、Popover）一律以 **Reka UI** 為基礎，不自己重寫無障礙行為。

### III. 效能（Performance）
- Lighthouse（手機模式）效能、無障礙、最佳做法、SEO 四項皆 **≥ 95**，每個頁面都測。
- 手機 LCP ≤ 2.5 秒、CLS ≤ 0.1、INP ≤ 200 ms。
- 首頁 JS ≤ 160 KB（gzip）；圖片使用 WebP／AVIF 並延遲載入。
- 例外：頁面載入完成後才動態載入的分析程式（PostHog）不算在 160 KB 內，另設上限 80 KB（gzip），以 E2E 測試檢查；Lighthouse 用不含分析金鑰的建置量測網站本身。
- 重量級模組（例如 d3-geo、world-atlas）只在需要時動態載入。

### IV. 設計系統（Design Tokens）
- 顏色、字型、字級、行高只能使用 `assets/css/tokens.css` 裡的 CSS 變數，**不可寫死色碼或字級**。
- 預設深色主題（深海藍 `#0F1B26` 底、水藍 `#7CCBE8` 輔助色），提供淺色切換。
- 字型：Inter + Noto Sans TC；程式碼與標籤用 JetBrains Mono。
- 新增 token 前先更新 tokens 檔與 Figma Variables，兩邊保持一致。
- 例外：程式碼區塊的**語法高亮顏色**可以使用第三方主題（Shiki）內建的顏色，不必放進 tokens；程式碼區塊的底色、外框與字型仍只能用 tokens，語法顏色在深淺兩色都要通過 4.5:1 對比（以 axe 驗證）。

### V. 測試（Testing）
- spec 裡的**每一條驗收標準都要有對應的 Playwright 測試**，測試名稱標註驗收編號（例如 `001-AC4`）。
- 邏輯函式（例如 mailto 連結產生、語系切換、地圖資料轉換）用 Vitest 寫單元測試。
- push 到 main 時執行 lint、Vitest、Playwright、Lighthouse CI，任一失敗即**不部署**，網站維持上一個正常版本。

### VI. 內容與程式分離（Content as Data）
- 文章、作品、經歷、近況、旅行足跡都放在 `content/` 或 `data/`（Markdown／YAML）。
- 新增內容**不需要改元件程式碼**；如果需要，代表資料結構設計錯了。
- 所有介面文字放 `locales/zh-TW.json`、`locales/en.json`，元件裡不寫死文案。

### VII. 隱私與保密（Privacy & Confidentiality）
- 不公開電話與住址；分析工具不蒐集可識別個人的資料。
- PostHog 以 `cookieless_mode: "on_reject"` 運作：訪客同意前不寫入 Cookie，同意後才記錄地理位置。
- **不放任何公司內部系統的畫面、程式碼或內部名稱**；在職專案寫角色與成果，可以寫技術挑戰與解法，但只描述問題類型與做法，不寫內部系統名稱、架構細節、數據或程式碼；封面不用實際畫面。
- 不把金鑰、token 寫進程式碼；前端公開值用 `NUXT_PUBLIC_*`，其他放 GitHub Actions secrets。

### VIII. 簡單優先（Simplicity）
- 靜態網站（Nuxt SSG），不自架後端與資料庫。
- 不做會員、後台 CMS、線上金流、聯絡表單；文章留言排在 V1。
- 新想法先放 V1，不擴大 MVP 範圍。

## 3. 技術基準

| 項目 | 選擇 |
|---|---|
| 框架 | Nuxt（SSG，`nuxt generate`） |
| 內容 | Nuxt Content（Markdown／YAML） |
| 樣式 | Tailwind CSS + `tokens.css` |
| 語言 | TypeScript（strict） |
| 元件基礎 | Reka UI（`reka-ui/nuxt`） |
| 多語系 | @nuxtjs/i18n（zh-TW 預設、`/en` 前綴） |
| 分析 | PostHog（同意後用 Cookie） |
| OG 圖 | MVP：靜態圖（內容的 cover 或全站預設圖 `public/og-default.png`）；V1 自動產生時用 nuxt-og-image |
| 地圖 | d3-geo + world-atlas TopoJSON |
| 測試 | Playwright（E2E）+ Vitest（單元） |
| 部署 | Cloudflare Workers 靜態資源 + hannahtw.com |
| CI | GitHub Actions |

更換任何一項都要先更新本表並寫下原因。

## 4. 程式碼規範

- ESLint + Prettier；commit 前自動格式化。
- 元件命名 PascalCase；composables 以 `use` 開頭。
- 事件名稱一律小寫英文加底線（例如 `email_click`、`career_form_click`），屬性不放姓名、Email 等個資。
- 外部連結在新分頁開啟並加 `rel="noopener"`。

## 5. 治理

- 本憲章優先於所有 spec 與 plan。
- 修改原則時：更新版本號（MAJOR：移除或改變原則；MINOR：新增原則；PATCH：文字修正），並在下方記錄。

### 修訂紀錄
- 1.0.0（2026-12-10）：初版。
- 2.0.0（2026-12-11）：VII 放寬在職專案的寫法，允許以抽象方式描述技術挑戰與解法（原為只寫角色與成果）。原因：招募方最想看解題過程，005-AC2 要求每個作品都有此段落。
- 3.0.0（2026-12-11）：V 的品質關卡從「PR 失敗即阻擋合併」改為「push 到 main 時失敗即不部署」。原因：一人開發，直接 push 到 main，不走 PR；用部署前的測試關卡防止壞掉的版本上線。main 另以 GitHub ruleset 禁止刪除與 force push。
- 3.0.1（2026-12-16）：VIII 的「新想法先放 V2」改成 V1。原因：原本的 V1.1（生活頁）已刪除，版本改為 MVP → V1，與 docs/prd.md 的範圍表一致。
- 3.1.0（2026-12-16）：IV 新增語法高亮顏色的例外。原因：004 FR-7 需要語法高亮，Shiki 主題的顏色寫在產生的 HTML；改成自訂 tokens 要多十幾個 token 並同步 Figma Variables。
- 3.1.1（2026-12-16）：技術基準的 OG 圖改為 MVP 用靜態圖、V1 才用 nuxt-og-image。原因：nuxt-og-image 產生中文圖需要把 Noto Sans TC 設成全站字型，會讓每頁多 300 多條 @font-face 並改變網站中文字型；docs/prd.md 本來就把「自動產生 OG 圖片」放在 V1。
- 3.1.2（2026-12-22）：第 4 節事件命名範例把 `resume_download` 換成 `career_form_click`。原因：006 不再提供 PDF 下載，`resume_download` 事件已移除。
- 4.0.0（2026-12-28）：III 的首頁 JS 上限不含延遲載入的分析程式，分析程式另設 80 KB 上限。原因：首頁 JS 已約 151 KB，posthog-js 最小組合（slim 版 + 自動擷取點擊）約 74 KB；網站本身的 JS 只能再減 10～15 KB（008 tasks T001～T006），而不用 posthog-js 就要放棄自動擷取點擊（008 FR-8a）。PostHog 在 `onNuxtReady()` 之後才載入，不影響 LCP 與首次互動。
- 5.0.0（2026-12-29）：III 的首頁 JS 上限從 150 KB 放寬到 160 KB。原因：網站本身已約 150 KB（Nuxt、Vue、vue-i18n 的基本成本約占一半），008 的 Cookie 橫幅與 PostHog 啟動程式加上後超過上限；為了省幾百 bytes 而拿掉 vue-i18n 的訊息編譯器（依賴 @nuxtjs/i18n 內部行為）或把橫幅樣式寫在 CSS（與其他元件不一致）不值得。160 KB 放得下目前的程式與約 5 KB 的空間，各頁 Lighthouse 效能仍為 98～100，效能分數 ≥ 0.95 的要求不變。
- 6.0.0（2026-12-30）：VIII 的「不做留言」改為文章留言排在 V1。原因：想讓讀者能直接在文章下留言；MVP 範圍不變，V1 再實作。
