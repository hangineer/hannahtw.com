---

description: "008 隱私權聲明、Cookie 同意與分析的任務清單"
---

# 任務清單：008 隱私權聲明、Cookie 同意與分析

**輸入**：`specs/008-privacy-analytics/` 的設計文件

**前置文件**：plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**測試**：需要。
- 憲章 V 規定每條驗收標準都要有同名的 Playwright 測試；SDD-README 規定先寫測試再寫程式。
- 每個故事的測試任務放在實作任務之前，寫完先確認會失敗。

**分組**：spec 沒有寫使用者故事，依功能分成三組。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 隱私權聲明頁 | FR-1、FR-2；008-AC1；R9 |
| US2 | Cookie 同意橫幅 | FR-3～FR-7b；008-AC2～AC6、AC9、AC10；R8 |
| US3 | PostHog 分析 | FR-8～FR-12；008-AC5（PostHog 部分）、AC7、AC8、AC11、AC12；R1～R7 |

## 格式：`[ID] [P?] [Story] 說明`

- **[P]**：可平行（不同檔案、不依賴未完成的任務）。
- **[Story]**：所屬故事（US1～US3）。
- **設計依據的編號**：R1～R9 = research.md；§1～§6 = contracts/ui-contract.md；資料規則寫成 `data-model.md 實體名`。

---

## Phase 1：JS 預算（US3 之前必須完成）

**目的**：首頁 JS 目前約 151.4 KB（gzip），上限 153,600 bytes（`lighthouserc.json`）；PostHog slim 版估計約 76 KB。Hannah 決定先減少現有 JS，騰出空間後再加 PostHog（2026-12-28）。US1、US2 不受影響，可以同時進行。

- [X] T001 `pnpm generate` 後，量出每個 lighthouserc 網址載入的 JS 總量（gzip）與前幾大的 chunk，寫在本任務下方。2026-12-24 的建置：主程式約 122 KB（Vue、vue-router、vue-i18n 含 message compiler、unhead）、Reka UI 下拉選單約 28 KB
  - 2026-12-28 結果（E2E 建置、`pnpm lhci` 的 `resource-summary`）：`/`、`/en` 151,430；`/about` 150,900；`/en/about` 150,341；`/blog/page/2` 148,034；`/projects/fixture-a` 147,733；`/blog/post-d` 147,268；`/blog`、`/en/blog` 146,402；`/resume` 144,917；`/travel` 143,107；`/projects` 143,016。
  - 首頁主程式（entry）124,022 bytes，幾乎是全部；Reka 下拉選單的 chunk 已不在首頁初始載入。entry 內依 `nuxi analyze`（未壓縮前逐模組 gzip，比實際大）：nuxt 56 KB、@vue/runtime-core 37 KB、@nuxtjs/i18n 22 KB、unhead 17 KB、vue-router 17 KB、@intlify/core-base 10 KB、@nuxtjs/mdc 8 KB、vue-i18n 8 KB、@intlify/message-compiler 7 KB。
- [X] T002 安裝 `posthog-js`（`pnpm add posthog-js`）；先在 `app/analytics/posthog.ts` 寫最小版本：只 import `posthog-js/dist/module.slim` 與 `posthog-js/dist/extension-bundles` 的 `autocapture`、`historyAutocapture`，由一個暫時的 client plugin 動態 import，建置後量出實際 gzip 大小，寫在本任務下方，作為要騰出的目標（R5）
  - 2026-12-28 結果：posthog-js 1.467.13 slim 版 + autocapture + historyAutocapture 的 chunk 為 **73,935 bytes**（gzip）。首頁加上後 225,365 bytes，超過 153,600 約 71.8 KB。量測用的暫時 plugin 已刪除；`app/analytics/posthog.ts` 的最小版本保留給 T028。
- [X] T003 [P] Reka UI 元件延遲 hydrate：`LocaleSwitcher`、`MobileMenu`、`ShareMenu` 改用 Nuxt 的延遲 hydration（例如 `hydrate-on-interaction`，事件要包含 `focus`，鍵盤使用者 Tab 到按鈕時也會 hydrate），讓 Reka 的 chunk 不在首頁初始載入；`tests/e2e/001-site-shell.spec.ts`、`focus.spec.ts`、`a11y.spec.ts`、`007-i18n.spec.ts` 仍通過
  - 2026-12-28：不需要。T001 量到 Reka 的 chunk 已不在任何頁面的初始載入裡，延遲 hydrate 省不到東西。
- [X] T004 [P] vue-i18n 不在瀏覽器端編譯翻譯：查出 007 T033 試 `bundle.dropMessageCompiler` 時 `/about`、`/resume` 出錯的原因（例如把 yml 資料的字串當翻譯傳給 `t()`、或翻譯檔沒有被預先編譯），修正後開啟，`pnpm test:e2e` 全部通過
  - 2026-12-28：開啟後 `/about`、`/resume` 在瀏覽器端丟 vue-i18n 的 SyntaxError（代碼 24）並變成 404，所有翻譯 key 都存在，原因未查出；已撤回。憲章改版後不再需要騰出空間。
  - 2026-12-29：US3 後首頁超出 161 bytes，重新處理。原因：SSG 時瀏覽器端從 `/_i18n/…/messages.json` 抓**未編譯**的翻譯，沒有編譯器時含 `{date}` 這類參數的翻譯無法套用（`footer.lastUpdated` 的 `<i18n-t>` 因此丟錯；`t()` 的參數也不會被替換）。修正：每個語言多掛一個 `cache: false` 的 `locales/client-loader.ts`，讓瀏覽器端改用建置時預先編譯的 JSON，再開啟 `dropMessageCompiler`。首頁 JS 153,761 → 151,804 bytes。
- [X] T005 若 T003、T004 後還不夠：依 T001 的清單找下一個來源（例如只在單頁用到的模組被打包進共用 chunk），每改一項都記錄減少的大小
  - 2026-12-28：憲章改版後不需要。另外 US2 的橫幅讓首頁增加約 2.1 KB、超過 150 KB；橫幅樣式改寫在 `base.css`（class 字串不進 JS）後為 153,534 bytes，通過。
- [X] T006 **關卡**：首頁 JS（含 T002 量到的 PostHog 大小）≤ 153,600 bytes 時才能開始 US3。達不到時停下來，把 T001～T005 的數字交給 Hannah，從 plan 階段提過的另外兩個做法選一個（修改憲章 III 讓延遲載入的分析程式另計上限；或不用 posthog-js，自己寫小程式直接呼叫 PostHog API，放棄自動擷取點擊）；選定後先改憲章或 spec，再繼續
  - 2026-12-28：**未通過**。需要減少約 71.8 KB；entry 裡可拿掉的只有 @intlify/message-compiler（T004）與 @nuxtjs/mdc 的瀏覽器端程式，估計合計 10～15 KB 以內，其餘是 Nuxt、Vue、vue-router、vue-i18n、unhead 本身。T004、T005 先不做，等 Hannah 決定。US1、US2 不受影響，先進行。
  - 2026-12-28：Hannah 選擇修改憲章 III（4.0.0）：延遲載入的分析程式不算在 150 KB 內，另設上限 80 KB。T029、T033 依此調整。

**檢查點**：`pnpm lhci` 全部通過；首頁 JS 加上 PostHog 的大小 ≤ 153,600 bytes

---

## Phase 2：基礎

**目的**：橫幅上線後每頁都會出現，可能蓋住既有測試要點擊的底部元素。**完成前不能開始 US2、US3。**

- [X] T007 `playwright.config.ts` 的 `use.storageState` 預設在 `` `http://localhost:${PORT}` ``（與 `baseURL` 同一個 origin；`storageState` 不支援萬用字元）的 `localStorage` 放 `hannahtw:consent=denied`，讓既有測試看不到橫幅；`tests/e2e/storage.spec.ts` 與之後的 008 測試用 `test.use({ storageState: { cookies: [], origins: [] } })` 還原成首次造訪（plan「影響既有功能」）
- [X] T008 [P] `tests/e2e/helpers.ts` 加：`presetConsent(page, state)`（`addInitScript` 寫入 `hannahtw:consent`）、`mockPostHog(page)`（`page.route("https://e2e-posthog.invalid/**")` 回 200，收集請求內容並解開 PostHog 的壓縮格式，回傳事件陣列）（R7）
- [X] T009 [P] `locales/zh-TW.json`、`locales/en.json` 加 `consent.*`（區塊名稱、說明文字、接受、拒絕、隱私權聲明連結文字；說明內容依 spec FR-3）與 `privacy.*`（頁面標題、最後更新日期）

**檢查點**：`pnpm test:e2e` 全部通過（行為不變）

---

## Phase 3：User Story 1 - 隱私權聲明頁（Priority: P1）🎯 MVP

**目標**：`/privacy`、`/en/privacy` 顯示 FR-1 的五個項目；缺少任一項就建置失敗。

**獨立測試**：`pnpm test:unit tests/unit/contentValidate.test.ts` 與 `pnpm test:e2e tests/e2e/008-privacy-analytics.spec.ts -g "008-AC1"`

### US1 的測試 ⚠️

- [X] T010 [P] [US1] `tests/unit/contentValidate.test.ts` 加隱私權聲明情境（暫存資料夾）：五個 H2 都有時無錯誤；中文缺一個、英文缺一個時，錯誤訊息格式依 `data-model.md PrivacyDoc`（例如 `content/en/privacy.md：缺少「## Contact」`）；`updatedAt` 缺少或格式錯誤時報錯
- [X] T011 [P] [US1] 新增 `tests/e2e/008-privacy-analytics.spec.ts`，加 `008-AC1`：`/` 的頁尾有隱私權聲明連結；`/privacy`、`/en/privacy` 各有五個 H2（標題依 spec FR-1）、`<time datetime>` 的最後更新日期、`<title>` 依 §6

### US1 的實作

- [X] T012 [US1] `content.config.ts` 新增 `privacy_zh`、`privacy_en` collection（`source: {lang}/privacy.md`），schema 欄位依 `data-model.md PrivacyDoc`（`title`、`updatedAt`）
- [X] T013 [US1] 新增 `content/zh/privacy.md`、`content/en/privacy.md`：依 spec FR-1 寫五個項目。寫之前先問 Hannah PostHog 專案建在美國還是歐盟（FR-1 第 4 項的資料存放區域），不留待填的文字；Cookie 名稱與保存期限依 spec FR-1 第 3、4 項。寫完請 Hannah 審閱文字
- [X] T014 [US1] `modules/content-validate.ts`：檢查兩個語系的 `privacy.md` 都存在、五個 H2 都有、`updatedAt` 是 `YYYY-MM-DD`（`data-model.md PrivacyDoc`）；在 `validateContent()` 呼叫
- [X] T015 [US1] `app/pages/privacy.vue`：取代 001 的暫時頁面，依語系讀 `privacy_zh`／`privacy_en`，用 `<ContentRenderer>` 顯示，最後顯示 `<time datetime>`；`useHead({ title })` 依 §6（R9）
- [X] T016 [P] [US1] `lighthouserc.json` 的 `url` 與 `tests/e2e/a11y.spec.ts` 的網址清單加 `/privacy`、`/en/privacy`

**檢查點**：US1 測試通過；`pnpm generate` 成功

---

## Phase 4：User Story 2 - Cookie 同意橫幅（Priority: P2）

**目標**：首次造訪出現橫幅；選擇後不再出現；頁尾可重新打開；只用鍵盤可操作；GPC 視同拒絕。

**獨立測試**：`pnpm test:e2e tests/e2e/008-privacy-analytics.spec.ts tests/e2e/storage.spec.ts -g "008-AC(2|3|4|5|6|9|10)"`

### US2 的測試 ⚠️

- [X] T017 [US2] 在 `tests/e2e/008-privacy-analytics.spec.ts` 加（首次造訪的 `storageState`）：
  - `008-AC2`：開 `/`，`role=region` 名稱「Cookie 同意」出現；開 404 頁、`/privacy` 也出現（spec FR-3）。
  - `008-AC3`：按「拒絕」後重新整理，橫幅不出現；另一個測試用 `presetConsent(page, "granted")`，並用 `addInitScript` 的 MutationObserver 記錄橫幅是否曾經出現過，載入過程中也不能出現（spec FR-5）。
  - `008-AC5`：頁尾「Cookie 設定」重新打開橫幅並可改選擇；`presetConsent("granted")` + 選 EN（寫入 `hannahtw_lang`）後改成拒絕，語系 Cookie 被刪除。PostHog 的部分在 T026。
  - `008-AC6`：只用鍵盤（Tab、Enter）完成接受與拒絕；從「Cookie 設定」打開時焦點在「接受」，選擇後焦點回到「Cookie 設定」；首次造訪時焦點不在橫幅（spec FR-7）。
  - `008-AC9`：`page.emulateMedia({ media: "print" })` 時橫幅不可見。
  - `008-AC10`：`addInitScript` 設定 `navigator.globalPrivacyControl = true`，橫幅不出現、`context.cookies()` 為空、`localStorage` 沒有 `hannahtw:consent`；點「Cookie 設定」後橫幅出現並可接受。
  - 橫幅顯示時捲到最底，頁尾的「Cookie 設定」按鈕不被橫幅蓋住（spec FR-3）。
- [X] T018 [US2] `tests/e2e/storage.spec.ts`：既有測試改用首次造訪的 `storageState`（T007）、維持「只有 `hannahtw:theme`」；新增 `008-AC4`：按「拒絕」後瀏覽數頁、切換主題與語系，沒有 Cookie，`localStorage` 只有 `hannahtw:consent`、`hannahtw:theme`（`data-model.md StoragePolicy`）
- [X] T019 [P] [US2] `tests/unit/` 新增或擴充 `useConsent` 的測試：`reopen()` 讓 `bannerOpen` 變 `true`；`grant()`／`deny()` 讓它變 `false`；`localStorage` 寫入失敗時 `state` 仍更新（spec FR-5a）

### US2 的實作

- [X] T020 [US2] `app/composables/useConsent.ts`：加 `bannerOpen`（`useState("consentBannerOpen")`）、實作 `reopen()`；`grant()`／`deny()` 時關閉（§2；`data-model.md ConsentBanner`）
- [X] T021 [US2] 新增 `app/components/CookieConsent.vue`：
  - DOM 與文字依 §1；`data-print-hide`；`position: fixed` 貼底，顏色、字級只用 tokens；兩個按鈕同樣的樣式與大小（spec FR-4）。
  - 掛載後才決定顯示：（`state === "unset"` 且 `navigator.globalPrivacyControl !== true`）或 `bannerOpen`（`data-model.md ConsentBanner`；R8）。
  - 焦點：`bannerOpen` 變 `true` 時移到「接受」；選擇後回到觸發的「Cookie 設定」按鈕（spec FR-7）。
  - 顯示時在 `document.body` 加與橫幅實際高度相同的 `padding-bottom`（`ResizeObserver`），關閉時移除（R8）。
  - 2026-12-28 實作時改為：顯示由 head 的 `CONSENT_INLINE_SCRIPT` 與 `<html data-consent-banner>` 加 CSS 控制（避免橫幅成為延後的 LCP）；底部空間與橫幅樣式寫在 `assets/css/base.css`（首頁 JS 預算）。research R8 已同步。
- [X] T022 [US2] `app/layouts/default.vue` 與 `app/error.vue` 的最後加 `<CookieConsent />`（plan「結構決定」）

**檢查點**：US2 測試通過；`pnpm test:e2e` 全部通過

---

## Phase 5：User Story 3 - PostHog 分析（Priority: P3）

**前置**：Phase 1 的 T006 關卡通過。

**目標**：未選擇與拒絕時以無 Cookie 方式記錄、不寫儲存；接受後用 Cookie；只開頁面瀏覽、離開頁面、自動擷取點擊；送出的內容沒有 Email。

**獨立測試**：`pnpm test:unit tests/unit/analytics.test.ts` 與 `pnpm test:e2e tests/e2e/008-privacy-analytics.spec.ts -g "008-AC(5|7|8|11|12)"`

### US3 的測試 ⚠️

- [X] T023 [P] [US3] 新增 `tests/unit/analytics.test.ts`：
  - `posthogConsentAction(state, posthogStatus)`：`data-model.md PostHog 對應` 的每一列。
  - `scrubEmails(event)`：`$el_text`、`$elements_chain`、`$elements[*].attr__href`、`$elements[*].$el_text`、`$current_url` 裡的 Email 換成 `[email]`；沒有 Email 的值不變；`null` 事件原樣回傳（R3）。
  - `posthogOptions({ host })`：包含 §4 表格的每一項，`extensionClasses` 有 `autocapture` 與 `historyAutocapture`（R5）。
- [X] T024 [P] [US3] `tests/unit/` 加 `useAnalytics` 的測試：PostHog 未載入時事件排隊、載入後依序送出；沒有金鑰時不排隊；PostHog 的 `capture` 丟錯時 `track()` 不丟錯（spec FR-10a）
- [X] T025 [US3] 在 `tests/e2e/008-privacy-analytics.spec.ts` 加（`mockPostHog`，首次造訪）：
  - `008-AC7`：點頁尾 Email，收到一個 `email_click`，`source: "footer"`。
  - `008-AC8`：不按橫幅、瀏覽兩頁再點頁尾 Email，收到兩個 `$pageview` 與 `email_click`，都帶 `$cookieless_mode: true`；`context.cookies()` 為空、`localStorage` 沒有 PostHog 的鍵、`sessionStorage` 為空。
  - `008-AC11`：按「接受」後出現 `ph_phc_e2e_posthog` Cookie，之後的事件沒有 `$cookieless_mode`。
  - `008-AC12`：點頁尾 Email 後，所有攔截到的請求內容都不含 `@`＋網域形式的 Email。
  - FR-10a：`page.route()` 讓 PostHog 請求失敗，點頁尾 Email 後 `hannahtw:track` 照常觸發、沒有 `pageerror`。
  - 2026-12-29：PostHog 會丟掉看起來像機器人的事件（User-Agent／`userAgentData` 含 HeadlessChrome、`navigator.webdriver`），`mockPostHog()` 在測試裡改掉這三項；正式設定不變。
- [X] T026 [US3] 在 `008-AC5` 補 PostHog 的部分：接受 → 改成拒絕後，沒有任何 PostHog 的 Cookie（`ph_` 或 `__ph_` 開頭），`sessionStorage` 的 `ph_` 鍵都被刪除，之後的事件回到 `$cookieless_mode: true`（spec FR-9）

### US3 的實作

- [X] T027 [US3] 新增 `app/utils/analytics.ts`：`posthogOptions({ host })`（§4）、`posthogConsentAction()`（`data-model.md PostHog 對應`）、`scrubEmails()`（R3）；不 import `posthog-js`
- [X] T028 [US3] 新增 `app/analytics/posthog.ts`：靜態 import slim 版與 extension bundles，匯出 `start(key, options)`，回傳 posthog 實例（R5）；改寫 T002 的最小版本，並刪除 T002 的暫時 plugin
  - 2026-12-29 實作時改為：同意狀態的對應（原 T030 的 `sync`）也放進這個檔案，`initPostHog(key, host, consent)`（原名 `start`） 回傳送出事件的函式；`app/utils/analytics.ts` 只被這個延遲載入的 chunk import，不進首頁 JS。
- [X] T029 [US3] `nuxt.config.ts`：`runtimeConfig.public.posthogKey`（預設空值）、`posthogHost`（預設 `https://us.i.posthog.com`）；`playwright.config.ts` 的建置指令帶入 `NUXT_PUBLIC_POSTHOG_KEY=phc_e2e`、`NUXT_PUBLIC_POSTHOG_HOST=https://e2e-posthog.invalid`（§4；R7）
- [X] T030 [US3] 新增 `app/plugins/posthog.client.ts`：沒有金鑰就結束；`onNuxtReady()` 後動態 import `app/analytics/posthog.ts` 並 `start()`；依 `posthogConsentAction(useConsent().state, posthog.get_explicit_consent_status())` 處理啟動時的狀態；監聽 `state` 變化：`opt_in` 時 `opt_in_capturing({ captureEventName: false })`，`clear` 時 `clear_opt_in_out_capturing()` 並刪除 `ph_`、`__ph_` 開頭的 Cookie 與 `sessionStorage` 的 `ph_` 鍵（R1、R2；`data-model.md StoragePolicy`）；載入失敗時靜默結束（spec FR-10a）
- [X] T031 [US3] `app/composables/useAnalytics.ts`：保留 `hannahtw:track`；有金鑰時，PostHog 已載入就 `capture`，還沒載入就排隊，由 T030 載入後送出；`capture` 包在 `try` 裡（§3；R6；spec FR-10a）
- [X] T032 [P] [US3] `app/components/AppFooter.vue`、`app/components/ServiceCard.vue`、`app/pages/about.vue` 的 `mailto:` 連結加 `class="ph-sensitive"`（§5；R3）
  - 2026-12-29：ServiceCard 的寫信卡片與關於我頁的 Email 連結網址由 `buildMailto()` 產生，同樣加上 `ph-sensitive`。
- [X] T033 [US3] 在 `tests/e2e/008-privacy-analytics.spec.ts` 加「憲章 III：PostHog chunk ≤ 80 KB」：從 `.output/public/_nuxt` 找出含 `opt_in_capturing` 的檔案，gzip 後 ≤ 81,920 bytes；`E2E_FIXTURES=1 pnpm generate && pnpm lhci`（不帶金鑰）全部通過（憲章 III 4.0.0；R7）
  - 2026-12-29：PostHog chunk 74,979 bytes（gzip）。不帶金鑰的 lhci 全部通過，首頁 JS 151,804 bytes（T004 拿掉訊息編譯器後）。

**檢查點**：US3 測試通過；`pnpm lhci` 全部通過

---

## Phase 6：收尾

- [X] T034 [P] 更新 `specs/001-site-shell/contracts/ui-contract.md` §5 與 `specs/007-i18n/contracts/ui-contract.md` §2：`reopen()` 由 008 實作、新增 `bannerOpen`；`useAnalytics()` 的 PostHog 行為指向 008 contracts §3
- [X] T035 [P] 更新 `app/pages/privacy.vue` 以外仍寫著「008 實作」的註解（`app/composables/useConsent.ts`、`useAnalytics.ts`）
  - 2026-12-29：程式註解已指向 008 的 FR／contracts／research，沒有「待 008 實作」的字樣，不需修改。
- [X] T036 執行 `pnpm lint`、`pnpm typecheck`、`pnpm test:unit`、`pnpm test:e2e`、`pnpm generate && pnpm lhci`，全部通過
  - 2026-12-29：lint、typecheck 通過；單元測試 239 項、E2E 320 項通過；不帶金鑰的 `pnpm generate && pnpm lhci` 17 個網址全部通過。
- [ ] T037 上線前（Hannah）：在 PostHog 專案開啟「Enable cookieless tracking」；在 GitHub Actions 的 variables 設定 `NUXT_PUBLIC_POSTHOG_KEY`、`NUXT_PUBLIC_POSTHOG_HOST`；依 quickstart.md §5 手動檢查一次（spec FR-8）

---

## 依賴與執行順序

### 階段依賴

- Phase 1 只擋 US3；US1、US2 可以跟 Phase 1 同時進行。
- Phase 2 → US2、US3。US1 只需要 T009（`privacy.*` 文字）。
- 全部完成 → Phase 6。

### 故事之間的依賴

- US1 獨立。
- US3 的 008-AC5、AC11 要按橫幅，需要 US2 先完成；其餘 US3 測試可以用 `presetConsent()` 先做。
- T003（Reka 延遲 hydrate）會改 `LocaleSwitcher.vue`，跟 US2 的 008-AC5（選 EN）測試有關，T003 先完成再寫 T017。

### 故事內部的順序

- 測試 → 確認失敗 → 實作 → 測試通過。
- US3：T027 → T028 → T029 → T030 → T031。

## 平行範例

```text
# Phase 1
T003 Reka 延遲 hydrate、T004 vue-i18n 預先編譯

# Phase 2
T008 helpers.ts、T009 locales

# US1
T010 contentValidate 測試、T011 AC1 E2E；T016 網址清單

# US3 測試
T023 analytics.test.ts、T024 useAnalytics 測試

# 收尾
T034 001／007 contracts、T035 註解
```

## 實作策略

### 先做 MVP（只做 US1）

Phase 2 的 T009 → US1：隱私權聲明頁取代暫時頁面，不依賴 JS 預算與橫幅。

### 逐步交付

1. US1 → 聲明頁上線。
2. US2 → 橫幅與同意狀態；此時 PostHog 還沒接上，`track()` 只觸發測試事件，不送資料。
3. Phase 1 關卡通過 → US3 接上 PostHog。關卡沒過就停在第 2 步，等 Hannah 決定。

## Phase 7: Convergence

- [X] T038 Hannah 決定 `sessionStorage` 的 `vue-router:scroll`（Nuxt 路由記錄的捲動位置，不含個資）：修改 spec 008-AC8、FR-7a 允許這個鍵，或關掉 Nuxt 的捲動位置儲存；依決定更新 `tests/e2e/008-privacy-analytics.spec.ts` 的 AC8 檢查 per 008-AC8、FR-7a (contradicts)
  - 2026-12-29：Hannah 選擇修改 spec：FR-7a 允許 `vue-router:scroll`，AC8 改成「`localStorage` 與 `sessionStorage` 都沒有 PostHog 的鍵」；AC8 測試改成 `sessionStorage` 除了這個鍵之外是空的。

## Phase 8：code-review 修正

- [X] T039 `app/utils/analytics.ts` 的 `clearPostHogStorage()`：瀏覽器封鎖儲存時讀 Cookie、`sessionStorage` 會丟錯，各包一層 `try`；`tests/unit/analytics.test.ts` 加測試（spec FR-10a）
- [X] T040 `pnpm-workspace.yaml` 的 `allowBuilds` 有 pnpm 留下的提示文字 `core-js: set this to true or false`，改成 `false`（core-js 的 postinstall 只印贊助訊息）
- [X] T041 橫幅比固定的底部空間高時會蓋住頁尾：`CookieConsent.vue` 用 `ResizeObserver` 把橫幅高度寫進 `--consent-height`，`base.css` 的 `padding-bottom` 改用它（量到前用原本的估計值）；`tests/e2e/008-privacy-analytics.spec.ts` 加 320px、字體 200% 的測試（spec FR-3）

## Phase 9：命名整理（Hannah 要求，全專案命名檢查的第一組）

- [X] T042 名稱改得具體、與行為一致；001、007、008 的 contracts 與 008 data-model 已同步，其餘舊任務與 research 保留當時的名稱
  - 同意邏輯從 `utils/localeMemory.ts` 移到新的 `utils/consent.ts`（`ConsentState`、`CONSENT_KEY`、`readConsent`、`CONSENT_INLINE_SCRIPT`）；讀入同意狀態拆到新的 `plugins/consent.client.ts`，`locale-memory.client.ts` 只負責語系 Cookie
  - `useConsent()`：`state` → `consent`、`bannerOpen` → `isBannerReopened`、`reopen()` → `reopenBanner()`
  - `bannerVisible(state, gpc, open)` → `shouldShowBanner(consent, hasGpc, isReopened)`；`CookieConsent.vue` 的 `gpc` → `hasGpc`、`root` → `bannerEl`
  - `useAnalytics.ts`：`sink` 拆成 `capture` 與 `pendingEvents`；`expectAnalytics` → `startQueueingEvents`、`send` → `captureSafely`；`posthog.ts` 的 `sync` → `syncConsentToPostHog`
  - `consentChangeAction`（`"write"`／`"clear"`）→ `localeCookieActionOnConsentChange`（`"remember"`／`"forget"`）；`localeCookie`、`clearLocaleCookie` → `buildLocaleCookie`、`buildExpiredLocaleCookie`
  - `useAlternatePath()`：`set`、`resolve` → `overrideAlternatePaths`、`alternatePathFor`
  - `modules/content-validate.ts` 的 `check` → `parseWithSchema`；`modules/site-data.ts`、`travel-geo.ts` 的 `schema` → `typesModulePath`

## Phase 10：JS 預算放寬與橫幅樣式

- [X] T044 憲章 III 改版 5.0.0：首頁 JS 上限 150 KB → 160 KB；`lighthouserc.json` 改成 163,840；`docs/prd.md` 與 008 plan、research、quickstart 同步
- [X] T045 `CookieConsent.vue` 的樣式改回 Tailwind class（原本為了 150 KB 寫在 `base.css`）；按鈕順序改成「拒絕」在左、「接受」在右；`clearPostHogStorage()` 簡化，PostHog 加 `cross_subdomain_cookie: false`
