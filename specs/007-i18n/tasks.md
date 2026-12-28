---

description: "007 多語系的任務清單"
---

# 任務清單：007 多語系

**輸入**：`specs/007-i18n/` 的設計文件

**前置文件**：plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**測試**：需要。
- 憲章 V 規定每條驗收標準都要有同名的 Playwright 測試；SDD-README 規定先寫測試再寫程式。
- 每個故事的測試任務放在實作任務之前，寫完先確認會失敗。
- 「建置失敗」類的驗收（AC3 系列）沿用 004 的做法：在 E2E 測試裡對暫存資料夾呼叫 `validateContent()`／`validate*()`。

**分組**：spec 沒有寫使用者故事，依驗收標準分成三組。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 切換語系停在同一頁、head 正確 | FR-1～FR-3；007-AC1、AC2、AC4；R6 |
| US2 | 內容與 yml 中英成對，缺了就建置失敗 | FR-4、FR-4a、FR-4b、FR-5；007-AC3、AC3a、AC3b、AC3c；R4、R5 |
| US3 | 根路徑偵測、同意後記住選擇 | FR-6、FR-7；007-AC5、AC6；R1～R3 |

## 格式：`[ID] [P?] [Story] 說明`

- **[P]**：可平行（不同檔案、不依賴未完成的任務）。
- **[Story]**：所屬故事（US1～US3）。
- **設計依據的編號**：R1～R7 = research.md；§1～§5 = contracts/ui-contract.md；欄位規則寫成 `data-model.md Entity.field`。
- **元件**：不新增元件（plan「結構決定」）。

---

## Phase 1：準備

**目的**：固定測試環境的瀏覽器語言，免得 US3 完成後既有測試與 Lighthouse 被導到 `/en`。

- [X] T001 [P] 在 `playwright.config.ts` 的 `use` 加 `locale: "zh-TW"`（R7）
- [X] T002 [P] 在 `lighthouserc.json` 的 `collect.settings` 加 `"chromeFlags": "--lang=zh-TW"`（R7）

**檢查點**：`pnpm test:e2e` 全部通過（行為不變）

---

## Phase 2：基礎（成對的測試資料）

**目的**：US2 的成對檢查會套用到 E2E 建置（R4），US1 的 AC4 也需要成對的文章。**完成前不能開始任何故事。**

- [X] T003 新增 `tests/fixtures/content/en/blog/post-d.md`～`post-l.md`（9 篇），front matter 欄位與對應的中文檔相同（`date`、`tags`、`cover` 一致），`title`、`description`、內文改英文；`post-c`（外部）與 `post-draft`（草稿）不補（data-model「ContentPair」）
- [X] T004 更新依賴英文文章數的既有測試：
  - `tests/e2e/002-home.spec.ts` 約第 180 行的 `expect(fixturePosts("en")).toHaveLength(2)`：002-AC10 的「只有 2 篇」改用 `app/e2e/HomeVariant.vue` 製造（沿用該檔現有的變體機制），不再依賴英文資料夾。
  - `tests/e2e/003-about.spec.ts`、`004-blog.spec.ts`：搜尋 `fixturePosts("en")`、`/en/blog`、檔頭註解「英文 2 篇」，改成新的數量（英文 11 篇已發布、2 頁；中文 12 篇、2 頁），寫在檔頭註解。
- [X] T005 更新 `specs/004-blog/contracts/ui-contract.md` §8 的測試資料說明（英文篇數）

**檢查點**：`pnpm test:e2e` 全部通過

---

## Phase 3：User Story 1 - 切換語系停在同一頁、head 正確（Priority: P1）🎯 MVP

**目標**：任一頁切換語系都停在另一語系的同一頁；每頁的 `lang`、hreflang、canonical 正確；分頁在另一語系沒有對應頁時指向列表第一頁。

**獨立測試**：`pnpm test:e2e tests/e2e/007-i18n.spec.ts -g "007-AC(1|2|4)"`

### US1 的測試 ⚠️

- [X] T006 [US1] 新增 `tests/e2e/007-i18n.spec.ts`，加：
  - `007-AC1`：在 `/resume` 用語系選單（`切換語系` → `English`）切換，停在 `/en/resume`，`<html lang="en">`。
  - `007-AC2`：對 `/`、`/about`、`/blog`、`/blog/post-d`、`/blog/page/2`、`/projects/fixture-a`、`/resume`、`/travel` 及其 `/en` 版本，檢查兩個語系的 hreflang、`x-default` 都存在且為 `https://hannahtw.com` 開頭（§1）。
  - `007-AC2` 有效性：上述每頁的 hreflang 路徑都存在於 `.output/public`（R6）。
  - `007-FR2`：在 `/blog?tag=vue#top` 切換成 EN，停在 `/en/blog?tag=vue#top`。
  - `007-AC4`：在 `/blog/post-d` 切換成 EN，停在 `/en/blog/post-d`；兩頁的 hreflang 互相指向。
- [X] T007 [P] [US1] 在 `tests/e2e/seo-head.spec.ts` 或 007 spec 加 sitemap 檢查：`.output/public/sitemap.xml` 中每個 `<loc>` 與 `xhtml:link` 的路徑都存在於 `.output/public`（R6 驗證方式）

- [X] T008 [P] [US1] 在 `tests/unit/blog.test.ts` 測 `alternateListPath(page, otherTotalPages)`：`page ≤ otherTotalPages` 回傳 `/blog/page/N`（第 1 頁為 `/blog`），超過時回傳 `/blog`（R6；測試資料兩語系頁數相同，這個情況只能用單元測試涵蓋）

### US1 的實作

- [X] T009 [US1] 新增 `app/composables/useAlternatePath.ts`：用 `useState` 保存「另一語系的覆寫路徑」（`{ [localeCode]: string } | null`），路由變化時清空；提供 `set(map)` 與 `resolve(code, fallback)`（R6）
- [X] T010 [US1] 在 `app/utils/blog.ts` 加 `alternateListPath()`；在 `app/pages/blog/page/[page].vue` 算出另一語系的總頁數（沿用 `PER_PAGE` 與列表查詢），用 `alternateListPath()` 的結果呼叫 `useAlternatePath().set()`（R6）
- [X] T011 [US1] `app/layouts/default.vue`：hreflang 的 `href` 經 `useAlternatePath().resolve()` 覆寫（完整網址用 `useSiteConfig().url`）；canonical 不變
- [X] T012 [US1] `app/components/LocaleSwitcher.vue`：選項的 `to` 改為 `useAlternatePath().resolve(l.code, switchLocalePath(l.code))`
- [X] T013 [US1] 若 T007 失敗：在 `nuxt.config.ts` 的 `sitemap` 設定排除分頁頁面的 alternate（或排除不存在的網址），使 T007 通過（R6）（T007 通過，不需要：sitemap 遇到不存在的另一語系頁會自動省略該 alternate，2026-12-24 以暫時增加的外部文章驗證）

**檢查點**：US1 測試通過；`pnpm lint`、`pnpm typecheck` 通過

---

## Phase 4：User Story 2 - 內容與 yml 中英成對（Priority: P2）

**目標**：缺另一語系的內容檔或 yml 欄位時建置失敗，並列出缺少的路徑；草稿與外部文章例外。

**獨立測試**：`pnpm test:unit` 與 `pnpm test:e2e tests/e2e/007-i18n.spec.ts -g "007-AC3"`

### US2 的測試 ⚠️

- [X] T014 [P] [US2] 在 `tests/unit/contentValidate.test.ts` 新增成對檢查的情境（暫存資料夾）：中有英無、英有中無、`projects/` 缺一邊、只有一邊且為 `draft: true`（不報錯）、拿掉 `draft` 後報錯、只有一邊且有 `external`（不報錯）。錯誤訊息格式依 §5（`data-model.md ContentPair`）
- [X] T015 [P] [US2] 在 `tests/unit/siteData.test.ts`、`tests/unit/profileSchema.test.ts` 加：只缺 `en`、只缺 `zh`、兩邊都缺時，錯誤訊息分別含 `.en：缺少英文`、`.zh：缺少中文`；更新現有斷言「需要 zh 與 en」（data-model「yml 語言欄位錯誤」）
- [X] T016 [US2] 在 `tests/e2e/007-i18n.spec.ts` 加：
  - `007-AC3`：暫存資料夾放 `content/zh/blog/a.md`，`validateContent()` 的錯誤含 `content/en/blog/a.md`。
  - `007-AC3a`：`content/zh/blog/b.md` 為 `draft: true` 時無錯誤；拿掉 `draft` 後錯誤含 `content/en/blog/b.md`。
  - `007-AC3b`：`post-c`（外部、只有中文）出現在 `/blog` 列表、不出現在 `/en/blog` 列表；`validateContent()` 對測試資料無錯誤。
  - `007-AC3c`：`validateResume()` 收到 `work[0].role` 只有 `zh` 的資料，錯誤含 `data/resume.yml` 與 `work[0].role.en`。

### US2 的實作

- [X] T017 [US2] `modules/content-validate.ts`：新增 `checkPairs(root, base, section, errors)`，對 `blog`、`projects` 比對 `zh`／`en` 檔名，依 `data-model.md ContentPair` 的例外略過草稿與外部文章；在 `validateContent()` 的語系迴圈後呼叫（R4）
- [X] T018 [P] [US2] `modules/site-data.ts` 的 `checkLocalized()`：分別回報缺 `zh`、缺 `en`（`${at}.zh：缺少中文`／`${at}.en：缺少英文`），兩邊都有才檢查字數（R5）
- [X] T019 [P] [US2] `modules/profile-schema.ts`：同 T018 的錯誤格式
- [X] T020 [US2] 確認正式內容通過成對檢查：`content/zh/blog/hello-world.md` 維持 `draft: true`（Hannah 決定，不補英文版）；`pnpm generate` 成功

**檢查點**：US2 測試通過；`pnpm generate` 成功

---

## Phase 5：User Story 3 - 根路徑偵測、同意後記住選擇（Priority: P3）

**目標**：英文瀏覽器開 `/` 跳到 `/en`；同意 Cookie 後記住語言選擇，拒絕或撤回時不留任何語系 Cookie。

**獨立測試**：`pnpm test:unit tests/unit/localeMemory.test.ts` 與 `pnpm test:e2e tests/e2e/007-i18n.spec.ts -g "007-AC(5|6)"`

### US3 的測試 ⚠️

- [X] T021 [P] [US3] 新增 `tests/unit/localeMemory.test.ts`：
  - `rootRedirectTarget()`：依 `data-model.md RootRedirect` 的四條規則逐一測試，含爬蟲 UA（`Googlebot`、`Chrome-Lighthouse`）、Cookie `en`／`zh-TW`／不合法值、`["en-US"]`、`["ja","en"]`、`["zh-TW","en"]`、`[]`。
  - Cookie 字串：寫入的屬性符合 `data-model.md LocaleCookie`；刪除用 `Max-Age=0`。
  - 同意狀態變化：`granted` 時寫入目前語系、`denied` 時刪除、`unset` 不動作（`data-model.md ConsentState`）。
- [X] T022 [US3] 在 `tests/e2e/007-i18n.spec.ts` 加（`test.use({ locale: "en-US" })` 的 describe 區塊）：
  - `007-AC5`：開 `/` 跳到 `/en`，`context.cookies()` 為空；開 `/blog/post-d` 停在中文。
  - `007-AC5` 補充：從 `/en` 用語系選單切回「中」，停在 `/`（站內導航不跳轉，§4）。
  - `007-AC6` 同意：`addInitScript` 寫入 `localStorage["hannahtw:consent"]="granted"`，在 `/` 切換成 EN，開新分頁開 `/` → 跳到 `/en`，Cookie 有 `hannahtw_lang=en`。
  - `007-AC6` 同意且記住中文：Cookie `zh-TW` 時開 `/` 不跳轉。
  - `007-AC6` 拒絕：寫入 `"denied"`，切換成 EN 後 `context.cookies()` 為空。

### US3 的實作

- [X] T023 [US3] 新增 `app/utils/localeMemory.ts`：`rootRedirectTarget({ userAgent, cookie, languages })`、`ROOT_REDIRECT_SCRIPT`（由 `rootRedirectTarget.toString()` 組成，讀 `document.cookie`、`navigator.languages`，`location.replace` 時保留 `search`、`hash`）、`localeCookie(code)`、`clearLocaleCookie()`、`readLocaleCookie(cookieString)`（R1、R2；`data-model.md LocaleCookie`、`RootRedirect`）
- [X] T024 [US3] `app/composables/useConsent.ts`：加 `state`（`useState`，client 啟動時讀 `localStorage["hannahtw:consent"]`，讀取失敗視為 `unset`）與 `grant()`、`deny()`（原為 `set(choice)`，2026-12-24 改名）；`reopen()` 維持 no-op（R3、§2；`data-model.md ConsentState`）
- [X] T025 [US3] `app/pages/index.vue`：`locale === "zh-TW"` 時用 `useHead` 輸出 `ROOT_REDIRECT_SCRIPT`（`tagPosition: "head"`、`tagPriority: "critical"`）；英文首頁不輸出（R1）
- [X] T026 [US3] 新增 `app/plugins/locale-memory.client.ts`：監聽 `useConsent().state`，變成 `granted` 時寫入目前語系、變成 `denied` 時刪除（只處理變化，不處理初始值）（R2）
- [X] T027 [US3] `app/components/LocaleSwitcher.vue`：選項點選時，若 `useConsent().state.value === "granted"` 寫入所選語系的 Cookie（R2、§3）
- [X] T028 [US3] 確認 `tests/e2e/storage.spec.ts` 仍通過（未選擇時沒有 Cookie、`localStorage` 只有 `hannahtw:theme`）

**檢查點**：US3 測試通過

---

## Phase 6：收尾

- [X] T029 [P] 在 `specs/008-privacy-analytics/spec.md` 的 FR-1 第 4 點補語系 Cookie 名稱與保存期限（`hannahtw_lang`、一年），並註明橫幅透過 `useConsent().grant()`／`deny()` 寫入同意狀態（§2）
- [X] T030 [P] 更新 `specs/001-site-shell/contracts/ui-contract.md` §5 的 `useConsent()` 簽名，指向 007 contracts §2
- [X] T031 執行 `pnpm lint`、`pnpm typecheck`、`pnpm test:unit`、`pnpm test:e2e`、`pnpm generate && pnpm lhci`，全部通過；`/` 的 Lighthouse 報告是中文首頁
  - 2026-12-24 結果：lint、typecheck、Vitest（207）、Playwright（281）通過；Lighthouse 四項分數 ≥ 96，`/` 量到中文首頁。**`resource-summary:script:size` 有 7 頁超過 150 KB（最高 158,133 bytes）**；HEAD（007 之前）同樣 7 頁超標（最高 157,854），007 只增加約 280 bytes，屬既有問題；Hannah 決定在 007 處理，見 T033，處理後 `pnpm lhci` 全部通過。
- [ ] T032 依 quickstart.md §4 手動檢查一次（Chrome 語言設英文）
  - 需要真的 Chrome 改語言設定，留給 Hannah 手動檢查。

---

## 依賴與執行順序

### 階段依賴

- Phase 1 → Phase 2 → 各故事 → Phase 6。
- Phase 1 必須在 US3 之前完成（否則 E2E 預設 `en-US` 會被導到 `/en`）。

### 故事之間的依賴

- US1、US2、US3 互不依賴，Phase 2 完成後可依任意順序進行。
- T012（US1）與 T027（US3）都改 `LocaleSwitcher.vue`，不要同時做。

### 故事內部的順序

- 測試 → 確認失敗 → 實作 → 測試通過。
- US3：T023 → T024 → T025～T027。

## 平行範例

```text
# Phase 1
T001 playwright.config.ts、T002 lighthouserc.json

# US2 測試
T014 contentValidate.test.ts、T015 siteData／profileSchema 測試

# US2 實作
T018 site-data.ts、T019 profile-schema.ts（T017 獨立檔案，也可同時）

# 收尾
T029 008 spec、T030 001 contract
```

## 實作策略

### 先做 MVP（只做 US1）

Phase 1 → Phase 2 → US1：切換語系與 head 正確，是英文版能被讀到、被搜尋到的基本條件。

### 逐步交付

1. US1 完成 → 英文版可用。
2. US2 → 防止漏翻譯上線。
3. US3 → 自動跳轉與記住選擇；完整的撤回流程待 008 橫幅完成後由 008-AC5 一併驗證。

## Phase 7: Convergence

- [X] T033 CRITICAL：找出 7 頁 JS 超過 150 KB（gzip）的主要來源（`/`、`/en`、`/about`、`/en/about`、`/blog/page/2`、`/blog/post-d`、`/projects/fixture-a`，最高 158,133 bytes），降到 `lighthouserc.json` 的 153,600 bytes 以下，`pnpm lhci` 全部通過；007 之前已超標（157,854），不是 007 造成，先請 Hannah 決定在 007 處理還是另開功能 per Constitution III (contradicts)
  - 2026-12-24 進度：`ThemeToggle.vue` 改用原生 `<button aria-pressed>`（Hannah 同意，001 spec FR-13、research、contract、plan 已同步），`pnpm lhci` 全部通過，首頁 151,400 bytes；試過 i18n `bundle.dropMessageCompiler`，會讓 `/about`、`/resume` 在瀏覽器端出錯（翻譯以 JSON 載入、執行時才編譯），已撤回。完整 E2E（281）通過。

## Phase 8：code-review 修正

- [X] T034 `app/plugins/locale-memory.client.ts`：在 `readConsent()` 的 try 裡才讀 `window.localStorage`，封鎖儲存的瀏覽器不會讓整個網站無法啟動（code-review）
- [X] T035 `modules/content-validate.ts`：兩邊都存在、一邊已發布另一邊是草稿時報錯（Hannah 同意；spec FR-5、007-AC3a、data-model ContentPair 已補）；測試加在 `tests/unit/contentValidate.test.ts` 與 `tests/e2e/007-i18n.spec.ts` 的 007-AC3a
- [X] T036 跑完整 `pnpm test:e2e` 與 `pnpm lhci`，確認 T033～T035 沒有破壞既有功能（2026-12-24：E2E 281 通過；lhci 全部通過，最大為首頁 151,407 bytes）
