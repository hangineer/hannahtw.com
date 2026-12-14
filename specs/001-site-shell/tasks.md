---

description: "Task list for 001 全站框架"
---

# Tasks: 001 全站框架（導覽列、頁尾聯絡區、深淺色、404）

**Input**: Design documents from `specs/001-site-shell/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**Tests**: 需要。憲章 V 規定每條驗收標準都要有同名的 Playwright 測試，SDD-README 規定先寫測試再寫程式。測試任務放在各故事的實作任務之前，先確認會失敗。

**Organization**: 依使用者故事分組。spec 的 4 個故事中，「招募方從導覽列一步進經歷頁」就是導覽列本身，併入 US1；404（FR-14）沒有對應的故事，另立 US4。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 導覽列：換頁、目前位置、語系切換、手機選單（含招募方一步進經歷） | 故事 1、2；FR-1～5；001-AC1、AC2 |
| US2 | 頁尾聯絡區與最後更新日期 | 故事 3；FR-6～10、FR-8a；001-AC3、AC4、AC5、AC8 |
| US3 | 深淺色主題 | 故事 4；FR-11～13；001-AC6 |
| US4 | 404 頁 | FR-14；001-AC7 |

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可平行（不同檔案、不依賴未完成的任務）
- **[Story]**: 所屬故事（US1～US4）
- 路徑依 plan.md「Source Code」：程式碼在 `app/`，資料在 `data/`、`locales/`，測試在 `tests/`

---

## Phase 1: Setup（專案骨架）

**Purpose**: 建立 Nuxt 專案與工具鏈（research R1、R2、R10、R11）

- [X] T001 初始化 Nuxt 4.7 專案：在 `package.json` 加入 nuxt、@nuxtjs/i18n、reka-ui、tailwindcss、@tailwindcss/vite、@nuxt/fonts、@nuxt/content 與開發依賴（typescript、@playwright/test、@axe-core/playwright、vitest、@nuxt/test-utils、wrangler、@lhci/cli、eslint、prettier），並加入 scripts：`dev`、`generate`、`preview:cf`（`wrangler dev`）、`test:unit`、`test:e2e`、`lhci`、`lint`、`spec:status`（保留既有的），保留 `packageManager: pnpm@12.28.0`
- [X] T002 建立 `nuxt.config.ts`：modules（`@nuxtjs/i18n`、`reka-ui/nuxt`、`@nuxt/fonts`、`@nuxt/content`、`./modules/last-updated`）、`css: ['~/assets/css/tokens.css']`、`vite.plugins: [tailwindcss()]`、`experimental.prerenderErrorPages: true`（R7）、`typescript.strict: true`
- [X] T003 在 `nuxt.config.ts` 設定 i18n（R6、R6a）：`strategy: 'prefix_except_default'`、`defaultLocale: 'zh-TW'`、`locales: [{ code: 'zh-TW', language: 'zh-TW', file: 'zh-TW.json' }, { code: 'en', language: 'en', file: 'en.json' }]`、`restructureDir: '.'`、`langDir: 'locales'`、`baseUrl: 'https://hannahtw.com'`、`detectBrowserLanguage: false`
- [X] T004 [P] 在 `nuxt.config.ts` 的 `fonts` 設定 Inter（400/500/600）、Noto Sans TC（400/500/700）、JetBrains Mono（400），來源 Google（R11）
- [X] T005 [P] 建立 `eslint.config.mjs` 與 `.prettierrc`（憲章 4），lint 規則包含 Vue 與 TypeScript
- [X] T006 [P] 建立 `wrangler.jsonc`：`assets.directory: "./.output/public"`、`assets.not_found_handling: "404-page"`、`compatibility_date` 設為今天（R7）
- [X] T007 [P] 建立 `vitest.config.ts`（`@nuxt/test-utils` 的 nuxt 環境，測試目錄 `tests/unit/`）
- [X] T008 [P] 建立 `playwright.config.ts`：`webServer` 先跑 `pnpm generate` 再 `pnpm preview:cf`，`baseURL` 為 wrangler 的本機網址；專案包含桌機與 375×667 手機兩種視窗（R10）
- [X] T009 [P] 建立 `lighthouserc.json`：手機模式，效能／無障礙／最佳做法／SEO 皆 `minScore: 0.95`，掃描 `.output/public` 的所有 HTML；另加 resource budget：`resource-summary:script:size`（JS 傳輸大小）上限 153600 bytes（150 KB），超過即失敗（憲章 III 首頁 JS ≤ 150 KB）
- [X] T010 [P] 建立 `.github/workflows/ci.yml`：`actions/checkout` 加 `fetch-depth: 0`（R8）；在 push 到 main 時執行；`test` job 依序 lint → test:unit → generate → test:e2e → lhci；`deploy` job 設 `needs: test`，執行 `pnpm generate` 與 `wrangler deploy`（`CLOUDFLARE_API_TOKEN` 取自 repo secrets），`test` 任一步失敗就不部署（憲章 V 3.0.0）

**Checkpoint**: `pnpm dev` 能啟動空白網站，`pnpm generate` 成功

---

## Phase 2: Foundational（所有故事共用的前置）

**Purpose**: 版面骨架、資料、共用 composables。**完成前不能開始任何故事。**

- [X] T011 [P] 建立 `locales/zh-TW.json` 與 `locales/en.json`，放入 data-model.md「介面文案」列出的所有鍵（中英文都要完整，`notFound.*` 兩邊都包含中英並列的內容）
- [X] T012 [P] 建立 `data/profile.yml`，欄位依 data-model.md 的 `Profile.name`、`Profile.email`、`Profile.social`（`SocialLink.type`、`SocialLink.url`）、`Profile.intro`、`Profile.avatar`；`email` 填 `hanforwork896@gmail.com`，LinkedIn、GitHub 網址先填實際網址
- [X] T013 在 `modules/profile-schema.ts` 建置時驗證 `data/profile.yml`，規則依 data-model.md 的 `Profile.email`（合法 Email）、`Profile.social`（至少 linkedin、github 各一）、`SocialLink.url`（`https://` 開頭）；不符合時建置失敗並指出欄位，並在 `nuxt.config.ts` 註冊此模組
- [X] T014 [P] 建立 `app/composables/useProfile.ts`：讀取 `data/profile.yml` 並依目前語系回傳 `{ zh, en }` 欄位的值
- [X] T015 [P] 建立 `app/composables/useMailto.ts`（contracts §5）：`(subject?: string) => string`，收件人取 `Profile.email`（data-model.md），主旨用 `encodeURIComponent`
- [X] T016 [P] 建立 `app/composables/useAnalytics.ts` 與 `app/composables/useConsent.ts`（contracts §5）：只定義介面，`track()`、`reopen()` 目前不做任何事，檔頭註明由 008 實作
- [X] T017 [P] 建立 `app/components/ExternalLink.vue`：固定 `target="_blank" rel="noopener"`（憲章 4）
- [X] T018 [P] 建立 `assets/css/base.css` 並加到 `nuxt.config.ts` 的 `css` 陣列（在 tokens.css 之後）：為所有可聚焦元素定義 `:focus-visible` 外框，顏色只用 tokens（例如 `--color-accent`），深淺色主題下對比都要足夠（憲章 II、IV）
- [X] T019 建立 `app/app.vue`（`<NuxtLayout><NuxtPage /></NuxtLayout>`）與 `app/layouts/default.vue`：`<header>`、`<main id="main">`、`<footer>` 三個地標與頁首「跳到主要內容」連結（contracts §1）；呼叫 `useHead(useLocaleHead())` 輸出 `<html lang>`、hreflang（zh-TW、en、x-default）、canonical（contracts §1a、R6a）
- [X] T020 建立暫時頁面，讓導覽連結與測試有目標：`app/pages/index.vue`、`app/pages/about.vue`、`app/pages/blog/index.vue`、`app/pages/blog/[slug].vue`、`app/pages/projects.vue`、`app/pages/resume.vue`，每頁只有 H1；在 `nuxt.config.ts` 的 `nitro.prerender.routes` 加入 `/blog/sample` 與 `/en/blog/sample`。檔頭註明「002～006 會取代」

**Checkpoint**: 每頁都有 header／main／footer 骨架，`pnpm generate` 產出中英文各頁

---

## Phase 3: User Story 1 - 導覽列（Priority: P1）🎯 MVP

**Goal**: 訪客在任何一頁都能換到主要頁面、看出目前位置、切換語系；手機上用選單操作。招募方一步就能進經歷頁。

**Independent Test**: 在任一頁點導覽列四個連結都能到達；在 `/blog` 與 `/blog/sample` 檢查標示；在 375 px 寬操作選單與 Esc。

### Tests for User Story 1 ⚠️

> 先寫測試並確認失敗，再實作

- [X] T021 [P] [US1] 在 `tests/unit/useNavState.test.ts` 測試所有路徑組合：`/`（都不標示）、`/blog`（page）、`/blog/sample`、`/blog/page/2`（section）、`/en/blog`、`/en/projects/x`，規則依 data-model.md「導覽連結」的狀態定義
- [X] T022 [P] [US1] 在 `tests/e2e/001-site-shell.spec.ts` 寫 `001-AC1`：只有四個連結且順序正確；`/blog` 的「文章」有 `aria-current="page"`；`/blog/sample` 的「文章」有 `aria-current="true"` 且有 `data-active`
- [X] T023 [P] [US1] 在 `tests/e2e/001-site-shell.spec.ts` 寫 `001-AC2`：375 px 寬點選單按鈕開啟 dialog，按 Esc 關閉且焦點回到選單按鈕；再開啟一次，點遮罩關閉且焦點回到選單按鈕（FR-5）

### Implementation for User Story 1

- [X] T024 [P] [US1] 建立 `app/composables/useNavState.ts`：導覽連結常數與狀態計算，依 data-model.md「導覽連結」的 `key`、路徑、文案鍵與狀態規則（R4）
- [X] T025 [P] [US1] 建立 `app/components/NavLinks.vue`：用 `useNavState()` 輸出四個 `NuxtLinkLocale`，`page` 加 `aria-current="page"`、`section` 加 `aria-current="true"`，兩者都加 `data-active`（同一視覺樣式，只用 tokens）
- [X] T026 [P] [US1] 建立 `app/components/LocaleSwitcher.vue`：Reka UI `DropdownMenu`，選項連到 `useSwitchLocalePath()` 的網址，`aria-label` 用 `nav.language`（R6）
- [X] T027 [P] [US1] 建立 `app/components/MobileMenu.vue`：Reka UI `DialogRoot`／`DialogTrigger`／`DialogPortal`／`DialogOverlay`／`DialogContent`，內含 `NavLinks`；觸發按鈕 `aria-label` 用 `nav.menu`；點選連結後關閉（R5）
- [X] T028 [US1] 建立 `app/components/AppHeader.vue`：左側 Logo「Hannah Wang」連首頁（`NuxtLinkLocale`）；`<nav aria-label>` 用 `nav.main`；≥ 768 px 顯示 `NavLinks`，< 768 px 顯示 `MobileMenu`；右側放 `LocaleSwitcher`（主題切換在 US3 加入）；放進 `app/layouts/default.vue` 的 `<header>`

**Checkpoint**: 001-AC1、001-AC2 通過；US1 可單獨展示

---

## Phase 4: User Story 2 - 頁尾聯絡區（Priority: P2）

**Goal**: 任何一頁的頁尾都找得到 Email 與社群連結，並顯示這一頁內容的最後更新日期。

**Independent Test**: 任一頁捲到頁尾看到聯絡區與正確連結；`/resume` 與 `/about` 顯示各自的日期，404 頁沒有日期。

### Tests for User Story 2 ⚠️

- [X] T029 [P] [US2] 在 `tests/unit/lastUpdated.test.ts` 測試：多個來源取最新、`{locale}` 佔位替換、沒有來源回傳 `null`、中英文格式（`2026/12/11`、`Dec 11, 2026`）
- [X] T030 [P] [US2] 在 `tests/unit/useMailto.test.ts` 測試：無主旨、有中文主旨（URL 編碼）、收件人為 `Profile.email`
- [X] T031 [P] [US2] 在 `tests/e2e/001-site-shell.spec.ts` 寫 `001-AC3`（任一頁捲到頁尾有聯絡區與 Email、LinkedIn、GitHub，且 `#contact` 存在）、`001-AC4`（Email 的 `href` 為 `mailto:hanforwork896@gmail.com`）、`001-AC5`（LinkedIn、GitHub 有 `target="_blank"` 與 `rel="noopener"`）
- [X] T032 [P] [US2] 在 `tests/e2e/001-site-shell.spec.ts` 寫 `001-AC8`：建置時注入固定的對照表（`data/resume.yml` → 2026-12-01、`content/zh/about.md` → 2026-11-15），檢查 `/resume`、`/about` 頁尾的 `<time>` 與 404 頁沒有 `<time>`；在 `modules/last-updated.ts` 支援以環境變數 `LAST_UPDATED_FIXTURE` 指定 JSON 檔取代 git 查詢（只供測試）

### Implementation for User Story 2

- [X] T033 [US2] 建立 `modules/last-updated.ts`（R8）：建置時對 `content/`、`data/` 每個檔案執行 `git log -1 --format=%cI -- <檔案>`，未 commit 的檔案改用修改時間；產生虛擬模組 `#last-updated`（對照表格式依 data-model.md「最後更新日期對照表」）；支援 T032 的 `LAST_UPDATED_FIXTURE`
- [X] T034 [US2] 建立 `app/composables/useLastUpdated.ts`：讀目前頁面 `definePageMeta` 的 `contentSources`（data-model.md「頁面內容來源」），替換 `{locale}`，回傳最新的 `Date` 或 `null`；另匯出依語系格式化的函式
- [X] T035 [US2] 在 T020 的暫時頁面加上 `definePageMeta({ contentSources })`：`resume.vue` → `['data/resume.yml']`、`about.vue` → `['content/{locale}/about.md']`、其他先不加；並建立最小的 `data/resume.yml` 與 `content/zh/about.md`、`content/en/about.md` 佔位檔讓建置能查到（檔頭註明 003、006 會取代）
- [X] T036 [US2] 建立 `app/components/AppFooter.vue`（contracts §3）：`<section id="contact">` 內有 `footer.invite` 文案、Email（`useMailto()`，點擊呼叫 `useAnalytics().track('email_click', { source: 'footer' })`）、LinkedIn、GitHub（`ExternalLink`，取自 `Profile.social`，data-model.md）；下方為版權宣告（年份為建置年，姓名取自 data-model.md 的 `Profile.name`）、隱私權聲明連結（`NuxtLinkLocale` 到 `/privacy`）、「Cookie 設定」按鈕（`useConsent().reopen()`）、最後更新日期 `<time datetime>`（`useLastUpdated()` 為 `null` 時不輸出）；< 768 px 時第一行 Email、第二行其他連結（FR-9）；放進 `app/layouts/default.vue` 的 `<footer>`

**Checkpoint**: 001-AC3、AC4、AC5、AC8 通過

---

## Phase 5: User Story 3 - 深淺色主題（Priority: P3）

**Goal**: 預設深色；切換後記住，下次造訪沿用，載入時不閃爍。

**Independent Test**: 切到淺色、重新整理，全程沒有出現深色畫面。

### Tests for User Story 3 ⚠️

- [X] T037 [P] [US3] 在 `tests/unit/useTheme.test.ts` 測試：沒有值時為 `dark`、`toggle()` 切換並寫入 `hannahtw:theme`、非法值視為 `dark` 並覆寫（data-model.md「主題偏好」的 `hannahtw:theme` 鍵與值）
- [X] T038 [P] [US3] 在 `tests/e2e/001-site-shell.spec.ts` 寫 `001-AC6`：切到淺色後重新整理，在第一次繪製前 `<html data-theme>` 已是 `light`（用 `page.addInitScript` 記錄 `DOMContentLoaded` 之前的屬性值，或擷取第一個畫面比對底色）

### Implementation for User Story 3

- [X] T039 [US3] 在 `nuxt.config.ts` 的 `app.head` 加入 inline script（實作時調整：不設定 `htmlAttrs` 的 `data-theme`，避免 hydration 時被重設，見 research R3）（`tagPosition: 'head'`，放在 stylesheet 之前）：讀 `localStorage` 的 `hannahtw:theme`，值為 `light` 時設定 `document.documentElement.dataset.theme`；讀取失敗時保持預設（R3、contracts §4）
- [X] T040 [P] [US3] 建立 `app/composables/useTheme.ts`（contracts §5）：`theme` ref 與 `toggle()`，讀寫 data-model.md「主題偏好」的 `hannahtw:theme`，同步 `<html data-theme>`
- [X] T041 [US3] 建立 `app/components/ThemeToggle.vue`：Reka UI `Toggle`，`aria-pressed` 為是否淺色，`aria-label` 依狀態用 `theme.toLight`／`theme.toDark`；加到 `app/components/AppHeader.vue` 右側與 `app/components/MobileMenu.vue` 內

**Checkpoint**: 001-AC6 通過

---

## Phase 6: User Story 4 - 404 頁（Priority: P4）

**Goal**: 不存在的網址回傳 404 狀態碼與自訂頁面，提供回首頁與主要頁面的連結。

**Independent Test**: `curl -I` 不存在的網址得到 404，頁面內容為自訂 404。

### Tests for User Story 4 ⚠️

- [X] T042 [P] [US4] 在 `tests/e2e/001-site-shell.spec.ts` 寫 `001-AC7`：開啟 `/not-exist` 與 `/en/not-exist`，回應狀態為 404，頁面有 404 文案與回首頁的連結，且 head 沒有 hreflang 與 canonical（contracts §1a）

### Implementation for User Story 4

- [X] T043 [US4] 建立 `app/error.vue`（R7、contracts §6）：用 `AppHeader` 與 `AppFooter` 包住內容（error.vue 不經過 layout）；中英並列的 `notFound.*` 文案；只放回首頁的連結；呼叫 `useHead(useLocaleHead({ seo: false }))` 只輸出 `<html lang>`；頁面不宣告 `contentSources`，所以頁尾沒有最後更新日期

**Checkpoint**: 001-AC7 通過；四個故事都可獨立運作

---

## Phase 7: Polish & Cross-Cutting

**Purpose**: 跨故事的品質檢查

- [X] T044 [P] 在 `tests/e2e/a11y.spec.ts` 用 `@axe-core/playwright` 掃描 `/`、`/blog`、`/blog/sample`、`/en`、404 頁，深色與淺色各一次，0 個 critical／serious 問題（憲章 II）
- [X] T045 [P] 在 `tests/e2e/focus.spec.ts` 用鍵盤 Tab 依序走過「跳到主要內容」、Logo、導覽連結、語系切換、主題切換、頁尾連結，每一個取得焦點時都有可見外框（`outline-style` 不是 `none` 且寬度 > 0），深色與淺色各一次（憲章 II）
- [X] T046 [P] 在 `tests/e2e/storage.spec.ts` 驗證：切換主題與語系、瀏覽數頁後，沒有任何 Cookie，`localStorage` 只有 `hannahtw:theme`（quickstart §4、008 FR-7a 前置）
- [X] T047 [P] 在 `tests/e2e/seo-head.spec.ts` 驗證 `/en` 的 `<html lang="en">`、三個 hreflang 與 canonical `https://hannahtw.com/en`，`/` 的 `lang="zh-TW"`（R6a、contracts §1a）
- [X] T048 執行 `pnpm generate` 並確認沒有 i18n 找不到 locale 檔的警告；如果 `restructureDir: '.'` 無效，改用 `createResolver` 以絕對路徑設定 `langDir`，並把結果記錄到 `specs/001-site-shell/research.md` R6
- [X] T049 執行 `pnpm lhci`，四項皆 ≥ 95；若中文字型拖累 LCP，調整 `@nuxt/fonts` 的字重或預載策略，並把結果記錄到 `specs/001-site-shell/research.md` R11
- [X] T050 依 `specs/001-site-shell/quickstart.md` 從頭跑一次所有檢查，確認全部符合預期
- [X] T051 [P] 在 `README.md` 補上開發指令（`pnpm dev`、`pnpm generate`、`pnpm preview:cf`、`pnpm test:unit`、`pnpm test:e2e`、`pnpm lhci`）
- [X] T052 在 GitHub 建立 branch ruleset `protect-main`（目標為 default branch，Active），只勾 **Restrict deletions** 與 **Block force pushes**，不要求 PR 或狀態檢查；並在 GitHub repo secrets 加入 `CLOUDFLARE_API_TOKEN`（`docs/tech-spec.md` 第 8 節）

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup（Phase 1）**：沒有前置，可立即開始
- **Foundational（Phase 2）**：依賴 Setup；**擋住所有故事**
- **US1～US4（Phase 3～6）**：都只依賴 Foundational，彼此獨立，可平行或依序（P1 → P4）進行
- **Polish（Phase 7）**：依賴所有故事完成

### 故事之間的小依賴

- US3 的 T041 會修改 US1 的 `AppHeader.vue`、`MobileMenu.vue`：若 US1 還沒做完，先只做 `ThemeToggle.vue`，等 US1 完成再放進去
- US4 的 T043 使用 `AppHeader`、`AppFooter`：沒有它們時 404 頁仍可運作，只是暫時沒有外框

### 故事內部順序

- 測試 → composables → 元件 → 放進 layout
- 標 [P] 的任務檔案不同，可平行

## Parallel Example

```text
# Setup：T001～T003 依序完成後，下列可同時進行
T004 字型 · T005 ESLint · T006 wrangler · T007 Vitest · T008 Playwright · T009 Lighthouse · T010 CI

# Foundational：T011、T012、T014～T018 可同時進行；T013 在 T012 之後；T019 → T020

# US1：先同時寫 T021、T022、T023；再同時做 T024～T027；最後 T028
# US2：先同時寫 T029～T032；再 T033 → T034 → T035 → T036
# US3：先同時寫 T037、T038；T039、T040 可同時；最後 T041
```

## Implementation Strategy

### MVP First（只做 US1）

1. Phase 1 Setup → Phase 2 Foundational
2. Phase 3 US1 導覽列
3. **停下來驗證**：001-AC1、001-AC2 通過，可以部署一個只有導覽列和空白頁的網站

### Incremental Delivery

1. Setup + Foundational → 骨架可建置、可部署
2. + US1 → 能換頁、切語系
3. + US2 → 能找到聯絡方式（F06，PRD 的核心需求之一）
4. + US3 → 深淺色
5. + US4 → 404
6. Polish → 無障礙、SEO、Lighthouse 全過，001 完成

`pnpm spec:status` 會依 `tasks.md` 的勾選數顯示 001 的進度。
