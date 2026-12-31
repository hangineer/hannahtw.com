---

> **已被 003 取代（2026-12-30）**，見 [006 spec](spec.md) 開頭說明。

description: "006 經歷的任務清單"
---

# 任務清單：006 經歷

**輸入**：`specs/006-resume/` 的設計文件

**前置文件**：plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**測試**：需要。
- 憲章 V 規定每條驗收標準都要有同名的 Playwright 測試；SDD-README 規定先寫測試再寫程式。
- 每個故事的測試任務放在實作任務之前，寫完先確認會失敗。
- 沒有驗收標準的功能需求（FR-5 證照、FR-5a 志工經歷）也寫 E2E，測試名稱用 `006-FR5`、`006-FR5a`。

**分組**：依使用者故事分組。spec 的故事 1 範圍較大，拆成 US1（標題列與工作經歷）和 US2（其他區塊）。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 一頁看完經歷：標題列、工作經歷、鍵盤路徑 | 故事 1；FR-1、FR-3；006-AC1、AC4、AC5（中文） |
| US2 | 其他區塊：內外部演講、寫作、志工經歷、證照、區塊順序 | 故事 1；FR-2、FR-4、FR-4a、FR-5、FR-5a；006-AC6 |
| US3 | 英文版 | 故事 2；006-AC5（英文）、AC6（英文） |
| US4 | 列印 | 故事 3；FR-6；006-AC2 |

FR-9（資料放在 `resume.yml`、網站不放 PDF）由 Phase 2 的資料層與 US2 的「沒有 PDF 連結」測試驗證。

## 格式：`[ID] [P?] [Story] 說明`

- **[P]**：可平行（不同檔案、不依賴未完成的任務）。
- **[Story]**：所屬故事（US1～US4）。
- **路徑**：依 plan.md 的「原始碼」結構。
- **設計依據的編號**：R1～R7 = research.md；§1～§10 = contracts/ui-contract.md；欄位規則寫成 `data-model.md Entity.field`。
- **元件**：不新增元件（R4）。標題列、工作經歷、證照、志工經歷都寫在 `app/pages/resume.vue`。

---

## Phase 1：準備

**目的**：清掉沒用的檔案，把經歷頁加進全站的品質檢查。

- [X] T001 [P] 刪除空檔 `data/experience.yml`；先用 `grep -rn "experience.yml" app modules tests` 確認沒有任何地方引用（R1）
- [X] T002 [P] 在 `lighthouserc.json` 的 `collect.url` 加 `http://localhost/en/resume`；在 `tests/e2e/a11y.spec.ts` 的 `PAGES` 加 `/resume`、`/en/resume`（R6）

**檢查點**：`pnpm lint` 通過

---

## Phase 2：基礎（所有故事共用的資料層）

**目的**：`resume.yml` 的新欄位、驗證、排序與格式函式、測試資料、頁面骨架。**完成前不能開始任何故事。**

### 先寫單元測試

- [X] T003 [P] 在 `tests/unit/siteData.test.ts` 的 `validateResume` 區塊：
  - 加一個 `baseResume()` 輔助函式，回傳合法的 `years`、`title`、`work`（1 筆、2 點成果）。
  - 現有的測試改成以 `baseResume()` 為底。新增必填欄位後，只有 `years` 和 `writing` 的物件會不合法。
  - 新增錯誤情境，每種欄位至少一個：缺 `title`、`work: []`、`start: "2023-13"`、`end` 早於 `start`、`highlights` 只有 1 點或 6 點、證照 `url` 不是 https、志工 `years: []` 或有重複年份、`note` 超過字數。錯誤訊息要包含 `data/resume.yml`、欄位路徑（例如 `work[0].highlights`）。
  - 加 `certifications`、`volunteer` 省略時合法的情境。
- [X] T004 [P] 新增 `tests/unit/resume.test.ts`，測 R3 的函式：
  - `formatYearMonth`：`2023-04` → 中文 `2023/04`、英文 `Apr 2023`。
  - `sortWork`：`start` 新到舊；`start` 相同時沒有 `end` 的在前。
  - `sortCertifications`：`date` 新到舊。
  - `sortVolunteer`：依 `max(years)` 新到舊。
  - 志工年份的顯示文字：由大到小，中文用「、」、英文用「, 」。

### 實作

- [X] T005 在 `modules/site-data.ts`：
  - `Resume` 型別加上 `title`、`work`、`certifications?`、`volunteer?`，新增 `WorkItem`、`CertificationItem`、`VolunteerItem` 型別。
  - 擴充 `validateResume()`，依 data-model.md 檢查：`Resume.title`、`Resume.work`、`Resume.certifications`、`Resume.volunteer`、`WorkItem.company`、`WorkItem.role`、`WorkItem.start`、`WorkItem.end`、`WorkItem.highlights`、`CertificationItem.name`、`CertificationItem.issuer`、`CertificationItem.date`、`CertificationItem.url`、`VolunteerItem.name`、`VolunteerItem.role`、`VolunteerItem.years`、`VolunteerItem.note`。
  - data-model.md `Resume.years`、`Resume.writing`（格式沿用 003）的檢查不改。
  - 新增一個 `YYYY-MM` 檢查函式，寫法比照現有的 `isDate`。
  - 改完 T003 要通過。
- [X] T006 [P] 新增 `app/utils/resume.ts`：`formatYearMonth`、`sortWork`、`sortCertifications`、`sortVolunteer`，以及志工年份的顯示函式。規則依 R3 與 data-model.md 的 `WorkItem.start`、`WorkItem.end`、`CertificationItem.date`、`VolunteerItem.years`。改完 T004 要通過
- [X] T007 更新 `data/resume.yml`，依 data-model.md 的「範例」加入佔位內容，開頭註解寫「待 Hannah 提供」（R7）：
  - `title`。
  - `work`：2 筆，其中 1 筆沒有 `end`。
  - `certifications`：1 筆。
  - `volunteer`：JSDC、COSCUP、VConf、The Mentorship。
  - data-model.md `Resume.years`、`Resume.writing` 的值不動。
  - 把開頭「其他欄位 006 再補」的註解改成目前的欄位說明。
- [X] T008 [P] 更新 `tests/fixtures/data/resume.yml`（R6）：
  - 保留 `years: 6` 和 `writing`。
  - 加 `title`。
  - 加 3 筆 `work`：檔案順序故意打亂，其中 1 筆沒有 `end`，1 筆有 5 點成果。
  - 加 2 張 `certifications`：檔案順序打亂，1 張有 `url`。
  - 加 2 筆 `volunteer`：1 筆 `years: [2024, 2023]`（檔案裡是亂序），1 筆有 `note`。
  - 開頭註解寫出每筆資料是給哪條驗收用的。
- [X] T009 改寫 `app/pages/resume.vue`，取代 001 的暫時頁面（§1、FR-6a）：
  - `definePageMeta({ contentSources: ["data/resume.yml", "data/talks.yml"] })`（R4）。
  - 用 `useHead` 設定 `title: t("resume.title")`，用 `useSeoMeta` 設定 `description: t("resume.description")`。
  - 外層 `<div>`，先放一個 `<h1 id="resume-title">`（`useProfile()` 的姓名）。
  - 在 `locales/zh-TW.json`、`locales/en.json` 加 `resume.title`、`resume.description`（§9）。
- [X] T010 [P] 新增 `tests/e2e/006-resume.spec.ts`：先寫「006 頁面可以開啟」測試（含 FR-6a）。`/resume` 與 `/en/resume` 都回 200、只有一個 `<h1>`、`<title>` 是 `經歷 · Hannah Wang`／`Resume · Hannah Wang`

**檢查點**：`pnpm test:unit` 全部通過；`pnpm generate` 成功；001-AC8（`/resume` 頁尾日期 2026/12/01）與 003 的 E2E 仍通過

---

## Phase 3：User Story 1 - 一頁看完經歷：標題列與工作經歷（Priority: P1）🎯 MVP

**目標**：招募方從導覽列進到經歷頁，看到姓名、期望職位、年資和完整的工作經歷。

**獨立驗證**：只做完這個故事，`/resume` 就有標題列和時間軸，006-AC1、AC4、AC5（中文）通過。

### US1 的測試 ⚠️

> 先寫，確認會失敗，再寫實作。

- [X] T011 [P] [US1] 在 `tests/e2e/006-resume.spec.ts` 加 `006-AC5`（中文）：`/resume` 標題列顯示「6 年經驗」和 fixture 的期望職位
- [X] T012 [P] [US1] 加 `006-AC1`：
  - `[data-testid="work-item"]` 依 `start` 新到舊排列，順序用 `readYaml` 讀 fixture 後排序比對。
  - 每筆有公司、職稱、起訖年月，以及 2～5 點成果。
  - 沒有 `end` 的那筆顯示「至今」，而且有 `data-current="true"`；其他筆沒有。
  - 有 `end` 的輸出 `<time datetime="YYYY-MM">`。
- [X] T013 [P] [US1] 加 `006-AC4`：
  - 從 `/` 開始只用鍵盤到 `/resume`，依 Playwright project 分兩種走法（用 `testInfo.project.name` 判斷）：
    - desktop：Tab 到導覽列「經歷」，按 Enter。
    - mobile：導覽列收在選單裡，先 Tab 到選單按鈕（`nav.menu` 的 aria-label）按 Enter 打開，再 Tab 到「經歷」按 Enter。
  - 兩種走法最後網址都要變成 `/resume`。
  - 在經歷頁一路按 Tab，焦點依畫面順序經過頁面上所有連結，而且每個焦點都有可見的外框（`outline-style` 不是 `none`）。
  - 用 `gotoHydrated`。

### US1 的實作

- [X] T014 [US1] 在 `locales/zh-TW.json`、`locales/en.json` 加 `resume.years`、`resume.present`、`resume.work.title`（§9）。`resume.years` 的英文用 vue-i18n 複數寫法 `{n} year of experience | {n} years of experience`，頁面用 `t("resume.years", years)` 呼叫（FR-1）
- [X] T015 [US1] 在 `app/pages/resume.vue` 寫標題列（§2）：`<section aria-labelledby="resume-title">`，裡面是 H1 姓名，以及「期望職位 · 年資」一行。期望職位用 data-model.md `Resume.title`，年資用 `t("resume.years", { n })`，資料來自 `import resume from "#resume"`
- [X] T016 [US1] 在 `app/pages/resume.vue` 寫工作經歷（§3）：
  - 用 `<section aria-labelledby="work-title">` 包一個 `<ol data-testid="work-list">`，每筆是 `<li data-testid="work-item">`。
  - 每筆內容：`<h3>` 職稱 · 公司、起訖年月、成果 `<ul>`。
  - 排序用 `sortWork`，年月用 `formatYearMonth`；沒有 `end` 時顯示 `t("resume.present")`。
  - 時間軸版面依 §3 與 FR-3a：手機單欄；`wide:`（768 px 以上或列印，`tokens.css` 的 `@custom-variant`）時改成三欄 grid。目前在職的那筆加 `data-current="true"`，用實心圓點加強調色。樣式用 Tailwind utility 寫在 template，線和圓點用 border 畫，顏色只用 tokens（憲章 IV）。
- [X] T017 [US1] 跑 T011～T013，確認通過

**檢查點**：US1 可以單獨展示

---

## Phase 4：User Story 2 - 其他區塊：內外部演講、寫作、志工經歷、證照（Priority: P2）

**目標**：經歷頁依 FR-2 的順序顯示所有區塊，頁面上沒有任何 PDF 連結。

**獨立驗證**：006-AC6、006-FR5、006-FR5a 通過；003 的寫作與演講測試仍通過。

### US2 的測試 ⚠️

- [X] T018 [P] [US2] 加 `006-AC6`：
  - `<main>` 裡各區塊的 `aria-labelledby` 依序是 `resume-title`、`work-title`、`talks-title`、`writing-title`、`volunteer-title`、`certifications-title`。
  - 頁面上沒有 `href` 以 `.pdf` 結尾的連結（FR-9）。
- [X] T019 [P] [US2] 加 `006-FR5`：證照依 `date` 新到舊排列，每筆有名稱、發證單位、`<time datetime="YYYY-MM">`；有 `url` 的那筆，驗證連結在新分頁開啟，而且有 `rel="noopener"`
- [X] T020 [P] [US2] 加 `006-FR5a`：志工經歷依最近一次參與年份新到舊排列；`years: [2023, 2024]` 那筆顯示「2024、2023」；有 `note` 的那筆顯示說明

### US2 的實作

- [X] T021 [US2] 在 `locales/zh-TW.json`、`locales/en.json` 加 `resume.certifications.title`、`resume.certifications.verify`、`resume.volunteer.title`（§9）
- [X] T022 [US2] 在 `app/pages/resume.vue` 的工作經歷後面，依序放 `<TalkList :items="talks" />` 和 `<WritingList :items="writing" />`，資料來自 `useWriting()`、`useTalks()`。這兩個元件不改（§4）
- [X] T023 [US2] 在 `app/pages/resume.vue` 的寫作後面寫志工經歷區塊（§6）：用 `sortVolunteer` 和年份顯示函式；依 data-model.md `Resume.volunteer` 的規則，0 筆時整個區塊不輸出（R5）
- [X] T024 [US2] 在 `app/pages/resume.vue` 的志工經歷後面寫證照區塊（§5）：用 `sortCertifications`；驗證連結用 `ExternalLink`，連結文字後面加 `common.newTab` 的 sr-only 提示；依 data-model.md `Resume.certifications` 的規則，0 筆時整個區塊不輸出（R5）
- [X] T025 [US2] 跑 T018～T020，以及 `tests/e2e/003-about.spec.ts`，確認都通過

**檢查點**：US1、US2 都通過

---

## Phase 5：User Story 3 - 英文版（Priority: P3）

**目標**：海外招募方在 `/en/resume` 看到完整的英文經歷。

**獨立驗證**：006-AC5（英文）、AC6（英文）通過。

### US3 的測試 ⚠️

- [X] T026 [P] [US3] 加 `006-AC5`（英文）：`/en/resume` 顯示「6 years of experience」和英文的期望職位
- [X] T027 [P] [US3] 加 `006-AC6`（英文）：
  - `/en/resume` 的區塊順序同中文版。
  - 標題依序是 Work experience、Talks & sharing、Writing、Volunteering、Certifications，以 `locales/en.json` 的實際值為準。
  - 年月是 `Apr 2023` 格式，沒有 `end` 的工作顯示 `Present`。

### US3 的實作

- [X] T028 [US3] 對照 `locales/zh-TW.json`，確認 `locales/en.json` 的 `resume.*` 每個 key 都有英文；`app/pages/resume.vue` 裡沒有寫死的中文（憲章 VI）。跑 T026、T027 確認通過

**檢查點**：中英文版都通過

---

## Phase 6：User Story 4 - 列印（Priority: P4）

**目標**：招募方用瀏覽器列印經歷頁（或另存為 PDF），印出來清楚、不破版。

**獨立驗證**：006-AC2 通過；人工列印預覽沒有問題。

### US4 的測試 ⚠️

- [X] T029 [US4] 加 `006-AC2`：
  - 用深色主題開 `/resume`，`page.emulateMedia({ media: "print" })`。
  - layout 的 `<header>`、`<footer>` 不可見。
  - `document.documentElement.scrollWidth <= clientWidth`。
  - `<h1>` 的文字顏色等於淺色主題的 `--color-text`（R2）。
  - `[data-testid="work-item"]` 的 `grid-template-columns` 是三欄（FR-3a）。

### US4 的實作

- [X] T030 [US4] 列印樣式（§7）：
  - `app/layouts/default.vue` 的 `<header>`、`<footer>`、跳到主要內容連結加 `data-print-hide`；`assets/css/base.css` 的 `@media print` 隱藏 `[data-print-hide]`。
  - `assets/css/tokens.css` 在 `[data-theme="light"]` 後面加 `@media print { :root, [data-theme] { … } }`，內容和淺色區塊相同（淺色的值是色碼，不是變數，無法用 `var()` 引用）；新增 `tests/unit/printTokens.test.ts` 比對兩邊。
  - `app/pages/resume.vue`：工作經歷、志工、證照的 `<li>` 加 `print:break-inside-avoid`。
- [X] T031 [US4] 跑 T029 確認通過；在深色主題下用瀏覽器列印預覽 `/resume` 看一次（quickstart §5.2）

**檢查點**：所有故事都通過

---

## Phase 7：收尾

- [X] T032 [P] 更新 `docs/tech-spec.md` 第 2 節：`resume.yml` 的說明改成「年資、期望職位、工作經歷、證照、志工經歷；writing（關於我與經歷頁共用）」，`talks.yml` 的說明補上「關於我與經歷頁共用」
- [X] T033 依 quickstart §2 逐項做一次錯誤的資料，確認 `pnpm generate` 會失敗，而且指出位置，再改回來
- [X] T034 跑完整檢查：
  - `pnpm lint && pnpm typecheck && pnpm test:unit && pnpm test:e2e`，001～005、009、a11y 全部通過。
  - `pnpm generate && pnpm lhci`：`/resume`、`/en/resume` 四項 ≥ 95。
  - 確認 `.output/public/` 裡沒有任何 `.pdf`（quickstart §5.3）。

---

## 依賴與執行順序

### 階段依賴

- **Phase 1 準備**：沒有依賴，可以馬上開始。
- **Phase 2 基礎**：Phase 1 之後。T003、T004 先寫；T005 依賴 T003；T006 依賴 T004；T007、T008 依賴 T005 的欄位定義，否則建置會失敗；T009 依賴 T007。**完成前不能開始任何故事。**
- **Phase 3～6 故事**：Phase 2 之後。都改同一個 `app/pages/resume.vue`，建議依 US1 → US2 → US3 → US4 的順序做。
- **Phase 7 收尾**：所有故事完成後。

### 故事之間的依賴

- US2 的區塊順序測試（T018）需要 US1 的工作經歷區塊已經存在。
- US3 只補英文版的驗證，依賴 US1、US2 的 locale key。
- US4 只動 `base.css`，可以和 US2、US3 平行。

### 故事內部的順序

測試（先失敗）→ locales → `resume.vue` 的區塊 → 跑測試確認通過。

---

## 平行範例

```text
# Phase 2：兩組單元測試同時寫
T003 tests/unit/siteData.test.ts
T004 tests/unit/resume.test.ts

# Phase 2：驗證完成後，正式資料和測試資料同時寫
T007 data/resume.yml
T008 tests/fixtures/data/resume.yml

# US1：三個 E2E 測試同時寫（同一個檔案的不同 test，注意合併）
T011 006-AC5、T012 006-AC1、T013 006-AC4

# 故事之間：US4 的列印樣式可以和 US2 平行
T030 assets/css/base.css  ‖  T022～T024 app/pages/resume.vue
```

---

## 實作策略

### 先做 MVP（只做 US1）

1. 完成 Phase 1、Phase 2。
2. 完成 Phase 3（US1）：經歷頁有標題列和工作經歷，招募方已經可以看完最重要的內容。
3. 停下來驗證 006-AC1、AC4、AC5。

### 逐步交付

1. US1 → 標題列與工作經歷（MVP）。
2. US2 → 補齊寫作、演講、證照、志工經歷。
3. US3 → 英文版驗證。
4. US4 → 列印。
5. 收尾：文件、完整檢查、LHCI。
