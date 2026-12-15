---

description: "Task list for 003 關於我"
---

# Tasks: 003 關於我

**Input**: Design documents from `specs/003-about/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**Tests**: 需要。
- 憲章 V 規定每條驗收標準都要有同名的 Playwright 測試，SDD-README 規定先寫測試再寫程式。
- 測試任務放在各故事的實作任務之前，先確認會失敗。
- spec 沒有 AC 的功能需求（FR-3、FR-5、FR-7；第二版另有 FR-1a）也寫 E2E，測試名稱用 `003-FRn`。FR-5、FR-7 已在第二版刪除，測試由 T059 移除。

**第二版（2026-12-15）**：T001～T053 是第一版，已完成，保留作為紀錄。spec 依參考網站改版後，新任務從 **T054** 接續編號（Phase 8～13），故事標籤從 **US5** 接續。第一版的 US1 中「工作方式」與 US2 整個故事已在 spec 刪除，由 T054～T059 移除。

**Organization**: 依使用者故事分組。spec 有 3 個故事；最新文章與精選作品沒有對應的故事，另立 US4。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 認識 Hannah：故事、最近在做的事、工作方式 | 故事 1；FR-1、FR-2、FR-5；003-AC1、AC2、AC6 |
| US2 | 工作之外：興趣卡片與旅行足跡 | 故事 2；FR-6、FR-7；003-AC3 |
| US3 | 可以找我聊的事 | 故事 3；FR-8、FR-9；003-AC4 |
| US4 | 最新文章與精選作品 | FR-3、FR-4；003-AC5、AC7 |

| US5 | 第二版：頭部（姓名、身分、連結）與故事 | 故事 1；FR-1、FR-1a；003-AC1、AC11 |
| US6 | 第二版：技術專長 | 故事 1；FR-11；003-AC8 |
| US7 | 第二版：寫作 | 故事 1；FR-12；003-AC9 |
| US8 | 第二版：演講與分享 | 故事 2；FR-13；003-AC10 |

FR-10（版面）分散在各故事的元件裡，由 Polish 階段的手動檢查驗證。

## Format: `[ID] [P?] [Story] Description`

- **[P]**：可平行（不同檔案、不依賴未完成的任務）。
- **[Story]**：所屬故事（US1～US4）。
- **路徑**：依 plan.md「Source Code」：
  - 程式碼在 `app/`，本地模組在 `modules/`，共用 schema 在 `schemas/`
  - 資料在 `data/`、`content/`、`locales/`
  - 測試在 `tests/`
- **設計依據的編號**：R1～R16 = research.md（第二版看 R11～R16）；§1～§9 = contracts/ui-contract.md。

---

## Phase 1: Setup（搬檔與共用文案）

**Purpose**: 003 會動到既有檔案的前置調整。每一項做完，001、002 的測試都要繼續通過。

- [X] T001 用 `git mv` 把 `app/pages/projects.vue` 搬到 `app/pages/projects/index.vue`，內容不變。新增 `app/pages/projects/[slug].vue` 暫時頁，寫法同 `app/pages/blog/[slug].vue`，開頭註解寫「暫時頁面（003），005 會取代」（R4）。確認 `tests/e2e/001-site-shell.spec.ts` 的導覽 `aria-current` 測試仍通過
- [X] T002 把 `locales/zh-TW.json`、`locales/en.json` 的 `home.now.*`（`label`、`reading`、`travel`、`learning`）搬到最上層的 `now.*`，內容不變（data-model.md「介面文案」）。同步修改 `app/components/StatusBubble.vue` 與 `tests/` 裡引用這些鍵的地方
- [X] T003 [P] 在 `lighthouserc.json` 的 `collect.url` 加 `http://localhost/en/about`（R10）

**Checkpoint**：`pnpm lint && pnpm typecheck && pnpm test:unit` 通過；跑完整 `pnpm test:e2e`，001、002 全部通過

---

## Phase 2: Foundational（所有故事共用的前置）

**Purpose**: 建置時的內容檢查、collections、頁面骨架、測試骨架。**完成前不能開始任何故事。**

### 建置時內容檢查（R5）

- [X] T004 [P] 撰寫 `tests/unit/contentValidate.test.ts`，測 `validateContent(rootDir, { fixtures })`：
  - 在暫存目錄建立假的 `content/`、`data/tags.yml`、`public/`。
  - 每條規則一個「失敗」案例，斷言錯誤訊息包含檔案路徑與欄位；另加一個「全部合法」案例。
  - about.md 的規則：
    - 欄位：data-model.md 的 `About.title`、`About.description`、`About.headline`、`About.workStyle`
    - 內文：data-model.md「About／內文」的 2–3 段、不可有標題
  - 作品的規則：
    - 欄位：data-model.md 的 `Project.title`、`Project.summary`、`Project.cover`（兩種圖檔都存在）、`Project.coverAlt`、`Project.category`、`Project.tech`（id 在 tags.yml）、`Project.period`、`Project.role`、`Project.featured`、`Project.order`、`Project.links`
    - 檔名：data-model.md「Project」的檔名規則
  - 另加一個案例：同時有多個錯誤時，全部都列出來。
- [X] T005 建立 `schemas/content.ts`：
  - 匯出 `aboutSchema`、`projectSchema`（zod），欄位與長度依 data-model.md 的 `About.*`、`Project.*`。
  - 圖檔是否存在、`tech` 是否在 tags.yml，由 T006 的模組檢查，不寫在 zod 裡。
  - 開頭註解說明：「content.config.ts 和 modules/content-validate.ts 共用這份 schema。」
- [X] T006 建立 `modules/content-validate.ts`（R5）：
  - 匯出 `validateContent`，讓 T004 通過。
  - 讀檔方式：用 `yaml` 解析 `---` 之間的 front matter，內文拿掉 HTML 註解後，以空行切段落來計數。
  - 讀檔範圍：
    - `about.md` 一律讀 `content/{zh,en}/about.md`。
    - 作品在 `fixtures` 為 true 時讀 `tests/fixtures/content/{zh,en}/projects/*.md`，否則讀 `content/{zh,en}/projects/*.md`。
    - 資料夾不存在時視為 0 個，不算錯。
  - 執行時機：`setup` 時依 `process.env.E2E_FIXTURES === '1'` 決定 `fixtures`，有錯誤就 `throw`，列出全部錯誤。
  - 監看檔案：把 `content/` 加入 `nuxt.options.watch`。
  - 註冊：在 `nuxt.config.ts` 的 `modules` 註冊，放在 `./modules/site-data` 之後。
  - 開頭註解用白話說明為什麼需要它：Nuxt Content 遇到格式錯誤只會略過檔案。
- [X] T007 修改 `content.config.ts`：
  - 新增 `about_zh`、`about_en`：來源 `{zh,en}/about.md`，查詢路徑 `/about`，一律讀正式的 `content/`，schema 用 `aboutSchema`。
  - 新增 `projects_zh`、`projects_en`：來源 `{zh,en}/projects/*.md`，`prefix: "/projects"`，E2E 時 `cwd` 同 blog，schema 用 `projectSchema`。
  - 更正錯誤的註解：「格式不對時建置會失敗」改成說明 schema 錯誤只會讓檔案被略過，真正的檢查在 content-validate 模組（R5）。
  - 用 `pnpm generate` 確認 `queryCollection('about_zh').path('/about').first()` 查得到。
- [X] T008 [P] 改寫 `content/zh/about.md`、`content/en/about.md` 為合法的佔位內容：
  - 欄位：符合 data-model.md 的 `About.title`、`About.description`、`About.headline`、`About.workStyle`。
  - 內文：2–3 段第一人稱故事。
  - 標示：檔案開頭用 HTML 註解標示「佔位內容，待 Hannah 提供」。

### 共用程式與骨架

- [X] T009 [P] 建立 `app/composables/useLatestPosts.ts`（§8）：把 `app/pages/index.vue` 的「目前語系最新 3 篇」查詢搬進來，`index.vue` 改用它。002 的 E2E（002-AC9、AC10）要仍然通過
- [X] T010 [P] 把 `tests/e2e/002-home.spec.ts` 的 `gotoHydrated`、`collectTrack`、`fixturePosts` 搬到 `tests/e2e/helpers.ts` 並匯出，002 改成 import。002 的測試要仍然通過
- [X] T011 修改 `modules/e2e-fixtures.ts`：
  - 加入 `/__e2e/about/:variant` 路由，指向新檔 `app/e2e/AboutVariant.vue`。
  - prerender §9 的 4 個 variant：`now-no-learning`、`now-empty`、`projects-two`、`projects-empty`。
  - `AboutVariant.vue` 先建立空殼，依 `route.params.variant` 分支，各故事再接上區塊。
- [X] T012 改寫 `app/pages/about.vue`：
  - `definePageMeta({ contentSources })`：依 R10。
  - 資料：用 `useAsyncData` 查目前語系的 `about_*`，查不到時 `throw createError({ statusCode: 404 })`。
  - head：`useHead({ title })` 用 `About.title`，`useSeoMeta({ description })` 用 `About.description`（§1）。
  - template：先放 `<div>`，各故事再依 §1 的順序加入區塊。
- [X] T013 建立 `tests/e2e/003-about.spec.ts` 骨架：
  - 從 `tests/e2e/helpers.ts` import 共用函式。
  - 讀取 `data/life.yml`、`data/services.yml` 的小工具，寫法同 002 讀 yml。
  - `test.describe` 分組：故事、工作之外、可以找我聊的事、文章與作品。

**Checkpoint**：`pnpm generate` 成功；quickstart §1 的 about.md 改壞情境都會讓建置失敗；001、002 的 E2E 全部通過

---

## Phase 3: User Story 1 - 認識 Hannah：故事、最近在做的事、工作方式（Priority: P1）🎯 MVP

**Goal**: 開啟 `/about` 就看到照片、一句介紹與故事，接著是最近在做的事和工作方式。

**Independent Test**: 003-AC1、AC2、AC6、003-FR5 通過；`/about` 在只有這三個區塊時就能部署。

### Tests for User Story 1 ⚠️

> 先寫測試、確認會失敗，再寫實作。

- [X] T014 [P] [US1] 在 `tests/unit/nowMonth.test.ts` 測 `formatNowMonth`（data-model.md「月份格式」）：
  - 一般情況：`2026-12-01` → `2026 年 12 月`／`Dec 2026`，`datetime: 2026-12`。
  - 月初：`2026-01-01` 在 `TZ=America/Los_Angeles` 下仍是 1 月（用 `vi.stubEnv` 或直接傳 Date 測 UTC）。
  - 補 0：月份不補 0。
- [X] T015 [P] [US1] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC1`：
  - 375 × 667 視窗下，照片 `<img>` 與 `<h1>` 的 `boundingBox` 下緣 ≤ 667。
  - 「經歷 →」「聯絡 →」在故事最後一個 `<p>` 之後（比較 DOM 順序）。
  - 點「經歷」到 `/resume`；點「聯絡」後 `#contact` 在視窗內。
- [X] T016 [P] [US1] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC2`：
  - `/about` 的 `section[aria-labelledby=now-title] li` 有三個，依序包含 fixture 的「測試新書」「測試城市」「測試主題」。
  - 每行的 `<time>` 文字依序是 `2026 年 12 月`、`2026 年 11 月`、`2026 年 9 月`，`datetime` 是 `2026-12` 等。
  - `/en/about` 是 `Dec 2026`、`Nov 2026`、`Sep 2026`。
- [X] T017 [P] [US1] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC6`：
  - `/__e2e/about/now-no-learning` 只有兩行，依序是在讀、最近去了。
  - `/__e2e/about/now-empty` 沒有 `section[aria-labelledby=now-title]`。
- [X] T018 [P] [US1] 在 `tests/e2e/003-about.spec.ts` 加 `003-FR5 工作方式`：`section[aria-labelledby=workstyle-title] li` 有 3 個，`<h3>` 文字和 `content/zh/about.md` 的 `workStyle[].title` 依序相同（測試用 `yaml` 讀 front matter）

### Implementation for User Story 1

- [X] T019 [US1] 在 `app/utils/now.ts` 加 `formatNowMonth(date, locale)`（§8，data-model.md「月份格式」，R3），讓 T014 通過
- [X] T020 [P] [US1] 建立 `app/components/AboutIntro.vue`（§2，R2）：
  - Props：`headline`（data-model.md `About.headline`）、about 文件本身（給 ContentRenderer）。
  - 照片：用 `useProfile()` 的 `Profile.avatar` 與 `name`。
  - 連結：文案沿用 `home.intro.resume`、`home.intro.contact`。
  - 樣式：只用 tokens。
- [X] T021 [P] [US1] 建立 `app/components/NowList.vue`（§3）：
  - Props：`items: NowItem[]`，0 筆時不輸出。
  - 每行用 `now.*` 文案，emoji `aria-hidden`，月份用 `formatNowMonth`，包在 `<time>`。
  - 標題用 `about.now.title`，在兩個語系檔加入這個鍵。
- [X] T022 [P] [US1] 建立 `app/components/WorkStyle.vue`（§5）：
  - Props：`items`（data-model.md `About.workStyle`），用 `<ol>` 輸出，排版 1 欄 → 桌機 3 欄。
  - 標題用 `about.workStyle.title`，在兩個語系檔加入這個鍵。
- [X] T023 [US1] 在 `app/pages/about.vue` 依 §1 順序放入 `AboutIntro`、`NowList`（`pickNowItems(useNow().items)`）、`WorkStyle`，讓 T015～T018 通過
- [X] T024 [US1] 在 `app/e2e/AboutVariant.vue` 接上 `NowList`：
  - `now-no-learning`：fixture 近況濾掉 `learning` 再 `pickNowItems`。
  - `now-empty`：傳空陣列。

**Checkpoint**：US1 的測試全部通過；`pnpm generate && pnpm lhci` 的 `/about` 四項 ≥ 95，把 JS 大小記在 research R1 下方

---

## Phase 4: User Story 2 - 工作之外：興趣卡片與旅行足跡（Priority: P2）

**Goal**: 看到 3–6 張興趣卡片，以及「去過 N 個國家／地區」與地圖縮圖。

**Independent Test**: 003-AC3、003-FR7 通過；`life.yml` 格式錯誤時建置失敗。

### Tests for User Story 2 ⚠️

- [X] T025 [P] [US2] 在 `tests/unit/siteData.test.ts` 加 `validateLife` 的案例：
  - 每條規則一個失敗案例，斷言錯誤訊息包含 `data/life.yml`、索引與欄位。
  - 規則依 data-model.md：
    - `LifeItem.id`、`LifeItem.title`、`LifeItem.description`
    - `LifeItem.icon`（sprite 裡必須有該 symbol）、`LifeItem.image`（兩種圖檔都存在）
    - icon 與 image 剛好填一個
    - 檔案共 3～6 筆
- [X] T026 [P] [US2] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC3`：`section[aria-labelledby=life-title]` 裡的卡片數量、`<h3>` 順序和 `data/life.yml` 的 `title.zh` 相同；每張卡片有 `svg use` 或 `img`，也有一段說明
- [X] T027 [P] [US2] 在 `tests/e2e/003-about.spec.ts` 加 `003-FR7`：
  - 結構：旅行子區塊 `section[aria-labelledby=travel-title]` 在 `life-title` 區塊裡，標題是 `<h3>`。
  - 國家數：`travel-count` 的文字是「去過 N 個國家／地區」，N 用 `countVisited` 算 `data/travel.yml`；區塊裡沒有連結。
  - 地圖：深色的那張可見。

### Implementation for User Story 2

- [X] T028 [P] [US2] 建立 `public/icons/life.svg`：4 個 `<symbol>`，id 是 `travel`、`fitness`、`reading`、`cooking`，24 × 24 線條圖示，`stroke="currentColor"`，不寫死顏色（憲章 IV），做法同 `public/icons/services.svg`
- [X] T029 [US2] 在 `modules/site-data.ts` 加入 life.yml，讓 T025 通過：
  - 型別與驗證：匯出 `LifeItem` 型別與 `validateLife`（data-model.md `LifeItem.*`、「3～6 筆」、icon／image 二選一）。
  - icon 檢查：驗證時讀 `public/icons/life.svg` 的 symbol id。
  - 虛擬模組：用既有的資料檔清單機制提供 `#life`。
- [X] T030 [P] [US2] 建立 `data/life.yml`：
  - 內容：4 筆佔位（`travel`、`fitness`、`reading`、`cooking`），都用 `icon`，符合 data-model.md `LifeItem.*`。
  - 標示：檔案開頭註解寫「佔位內容，待 Hannah 提供」，並說明 icon／image 的寫法。
- [X] T031 [P] [US2] 建立 `app/composables/useLife.ts`，讀 `#life`，寫法同 `useServices.ts`（§8）
- [X] T032 [P] [US2] 建立 `app/components/LifeCard.vue`（§6）：有 `icon` 時用 `<svg><use>`，有 `image` 時用 `<picture>`（`alt=""`、`loading="lazy"`）；名稱用 `<h3>`
- [X] T033 [P] [US2] 修改 `app/components/TravelPreview.vue`：加 `headingLevel?: 'h2' | 'h3'` prop（§6），預設 `h2`；外層 padding 在子區塊模式時縮小。首頁輸出不變，002 的 `002-FR15` 要仍然通過
- [X] T034 [US2] 建立 `app/components/LifeSection.vue`：
  - 結構：`<section aria-labelledby="life-title">` + `<h2>`（`about.life.title`，在兩個語系檔加入這個鍵）。
  - 卡片：`LifeCard` 排成 `<ul>`，手機 1 欄、平板與桌機 2 欄（FR-10）。
  - 旅行：最後放 `<TravelPreview heading-level="h3" />`。
  - 頁面：放進 `about.vue`（§1 第 6 個），讓 T026、T027 通過。

**Checkpoint**：US1、US2 的測試全部通過；quickstart §1 的 life.yml 改壞情境都會讓建置失敗

---

## Phase 5: User Story 3 - 可以找我聊的事（Priority: P3）

**Goal**: 看到「可以找我聊的事」與 6 張卡片，點擊後直接寫信或開啟表單。

**Independent Test**: 003-AC4 通過；首頁服務區塊不受影響。

### Tests for User Story 3 ⚠️

- [X] T035 [P] [US3] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC4`，可重用 002-AC7、AC8、AC13 的寫法與 `collectTrack`：
  - 卡片：`section[aria-labelledby=services-title]` 的 `<h2>` 是「可以找我聊的事」，下方有 FR-8 的副標，標題列沒有「聊聊合作」，共 6 張卡片，順序同 `data/services.yml`。
  - 中文版：點「講者與主持」開啟對應的 mailto，送出 `email_click`（`source: service_card`、`topic: speaking-hosting`）。
  - 職涯諮詢：在新分頁開啟、有 `rel="noopener"`，送出 `career_form_click`（`source: about`）。
  - 英文版：mailto 主旨是英文名稱。

### Implementation for User Story 3

- [X] T036 [US3] 修改 `app/components/ServicesSection.vue`：
  - 加 props：`titleKey`、`subtitleKey`、`contactLink`（§7），預設值讓首頁輸出完全不變。
  - 有 `subtitleKey` 時，在 `<h2>` 下方輸出 `<p>`。
  - 002 的 `002-AC6～AC8`、`AC13` 要仍然通過。
- [X] T037 [US3] 在 `locales/zh-TW.json`、`locales/en.json` 加 `about.services.title`、`about.services.subtitle`（中文用 spec FR-8 原文，英文另擬）。在 `about.vue` 依 §1 放入 `<ServicesSection source="about" … :contact-link="false" />`（§7），讓 T035 通過

**Checkpoint**：US1～US3 的測試全部通過；首頁的 002 E2E 全部通過

---

## Phase 6: User Story 4 - 最新文章與精選作品（Priority: P4）

**Goal**: 看到最新 3 篇文章，以及依 `order` 排序的最多 3 個精選作品。

**Independent Test**: 003-AC5、AC7、003-FR3 通過；正式建置沒有作品時，精選作品區塊不輸出。

### Tests for User Story 4 ⚠️

- [X] T038 [P] [US4] 撰寫 `tests/unit/project.test.ts`，依 data-model.md「精選作品的挑選」：
  - `compareProjects`：依 `Project.order` 比較；`order` 相同時依 `Project.period` 開始年月，新的在前。`至今`、`present` 都要能解析。
  - `pickFeatured`：只取 `Project.featured`，最多 3 個。
  - 情境：0、2、4 個精選作品的結果。
- [X] T039 [P] [US4] 建立 `tests/fixtures/content/{zh,en}/projects/*.md`：
  - 數量：中英文各 5 個，檔名相同，例如 `fixture-a.md`～`fixture-e.md`。
  - 精選：4 個 `featured: true`，`order` 為 1、2、2、5，兩個 `order: 2` 的 `period` 一新一舊；1 個非精選（R9）。
  - 封面：全部用 `/images/avatar`，因為正式網站的 `public/` 不放測試圖。
  - 標籤：`tech` 用 `data/tags.yml` 既有的 id。
  - 其他欄位：都符合 data-model.md `Project.*`。
- [X] T040 [P] [US4] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC5`：
  - 卡片：`section[aria-labelledby=projects-title]` 有 3 張卡片，依序是 order 1、order 2 中期間較新的、order 2 中期間較舊的。
  - 連結：每張卡片的名稱連到 `/projects/<slug>`，「看全部作品 →」連到 `/projects`。
  - 封面：有 `alt`、`loading="lazy"`。
- [X] T041 [P] [US4] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC7`：`/__e2e/about/projects-two` 有 2 張卡片；`/__e2e/about/projects-empty` 沒有 `section[aria-labelledby=projects-title]`
- [X] T042 [P] [US4] 在 `tests/e2e/003-about.spec.ts` 加 `003-FR3`：
  - 中文版：`/about` 的 `section[aria-labelledby=posts-title]` 有 3 篇，順序和 `fixturePosts('zh')` 的前 3 篇相同。
  - 英文版：`/en/about` 依英文 fixture 數量顯示。
  - 連結：「看全部文章」連到 `/blog`。

### Implementation for User Story 4

- [X] T043 [US4] 建立 `app/utils/project.ts`：`compareProjects`、`pickFeatured`（§8，data-model.md `Project.order`、`Project.period`、`Project.featured`），讓 T038 通過
- [X] T044 [P] [US4] 建立 `app/components/ProjectCard.vue`（§4）：
  - 封面：`<picture>` 用 data-model.md `Project.cover`，`alt` 用 `Project.coverAlt`，16:9，`loading="lazy"`。
  - 名稱：用 `<h3>` + `NuxtLinkLocale`。
  - 說明：`Project.summary`。
  - 技術標籤：用 `useTags()` 或 `#tags` 把 `Project.tech` 的 id 轉成目前語系的名稱，只顯示文字（R4）。
- [X] T045 [US4] 建立 `app/components/FeaturedProjects.vue`：
  - 卡片：0 個時不輸出；排成 `<ul>`，手機 1 欄、平板 2 欄、桌機 3 欄（FR-10）。
  - 標題列：右側是「看全部作品 →」。
  - 文案：在兩個語系檔加 `about.projects.title`、`about.projects.all`。
- [X] T046 [US4] 在 `app/pages/about.vue` 依 §1 放入 `LatestPosts`（用 `useLatestPosts()`）與 `FeaturedProjects`，讓 T040、T042 通過：
  - 查詢：用 `useAsyncData` 查目前語系的 `projects_*`，條件 `featured = true`，選取卡片需要的欄位。
  - 排序：交給 `pickFeatured`。
- [X] T047 [US4] 在 `app/e2e/AboutVariant.vue` 接上 `FeaturedProjects`：`projects-two` 用 `pickFeatured` 結果的前 2 個，`projects-empty` 傳空陣列，讓 T041 通過

**Checkpoint**：所有故事的測試通過；`pnpm generate`（正式資料）的 `/about` 沒有 `projects-title`

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T048 [P] 在 `tests/e2e/003-about.spec.ts` 加結構測試：
  - 整頁只有一個 `h1`。
  - `main section[aria-labelledby]` 的順序和 §1 相同；`travel-title` 是 `life-title` 的子區塊。
  - 標題層級沒有跳號。
- [X] T049 [P] 在 `tests/e2e/a11y.spec.ts` 的 `PAGES` 加 `/about`、`/en/about`，深淺兩色都掃描，0 個 serious／critical
- [X] T050 [P] 更新 `docs/tech-spec.md` 第 2 節目錄樹：加 `data/life.yml`、`schemas/`、`modules/content-validate.ts`、`app/pages/projects/`
- [X] T051 依 quickstart.md §1 逐項把資料改壞，確認每一項都讓建置失敗，沒有「略過檔案但建置成功」的情況，測完還原
- [X] T052 跑完整檢查：`pnpm lint`、`pnpm typecheck`、`pnpm test:unit`、`pnpm test:e2e`（跑之前確認 8787 沒被占用）、`pnpm generate && pnpm lhci`。把 `/about`、`/en/about` 的分數與 JS 大小記在 research R1 下方
- [X] T053 依 quickstart.md §4 手動檢查，包括 375、768、1280 三種寬度、深淺色、鍵盤順序，以及首頁沒有被改壞；結果寫進 quickstart.md 最後的「檢查紀錄」

---

## Phase 8: Setup（第二版：移除已刪除的區塊，R15）

**Purpose**: 先把 spec 刪掉的「工作方式」「工作之外 + 旅行足跡預覽」從程式、資料、文案、測試中移除，確認一切乾淨再加新功能。

- [X] T054 刪除 `app/components/WorkStyle.vue`、`LifeSection.vue`、`LifeCard.vue` 與 `app/composables/useLife.ts`；`app/pages/about.vue` 拿掉這兩個區塊，`contentSources` 拿掉 `data/life.yml`、`data/travel.yml`（research R15）
- [X] T055 [P] `modules/site-data.ts` 移除 `LifeItem`、`validateLife`、`#life` 來源；刪除 `data/life.yml`、`public/icons/life.svg`；`tests/unit/siteData.test.ts` 移除 validateLife 的測試
- [X] T056 [P] `schemas/content.ts` 與 `modules/content-validate.ts` 拿掉 `workStyle` 的定義與檢查（依 data-model.md `About.workStyle`：檔案裡有這個欄位時不報錯）；`content/{zh,en}/about.md` 刪除 `workStyle`；`tests/unit/contentValidate.test.ts` 刪除 workStyle 相關測試，並加一個「有多餘的 workStyle 不報錯」的測試
- [X] T057 [P] `app/components/TravelPreview.vue` 移除 `headingLevel` prop，回到首頁的單一用法（固定 `h2`、`mt` 與字級同 002）
- [X] T058 [P] `locales/zh-TW.json`、`locales/en.json`：刪除 `about.workStyle`、`about.life`；新增 `about.intro.email`、`about.skills.title`、`about.writing.title`、`about.talks.title`（文案見 data-model.md「介面文案」）
- [X] T059 `tests/e2e/003-about.spec.ts` 刪除 `003-AC3`、`003-FR5`、`003-FR7` 測試；跑 `pnpm lint`、`pnpm typecheck`、`pnpm test:unit`，以及 002、003 的 E2E，全部通過

**Checkpoint**: 關於我頁只剩第一版保留的區塊，所有測試通過；首頁不受影響。

---

## Phase 9: Foundational（第二版共用的測試資料與測試頁）

- [X] T060 [P] 建立 E2E 測試資料 `tests/fixtures/data/skills.yml`（4 項，至少 1 項有 `{ zh, en }` 的 item）、`tests/fixtures/data/resume.yml`（`years` 與 `writing` 3 筆，檔案順序故意是 2025、2026、2024，其中 1 筆沒有 `note`）、`tests/fixtures/data/talks.yml`（2025-12-11 有 1 個連結、2026-06-29 沒有連結，檔案順序是舊的在前）
- [X] T061 [P] `modules/e2e-fixtures.ts` 的 `E2E_VARIANTS.about` 加 `writing-empty`、`talks-empty`（contracts §9）

**Checkpoint**: 測試資料與測試頁路由就緒，各故事可以開始。

---

## Phase 10: User Story 5 - 頭部與故事（Priority: P1）🎯 MVP

**Goal**: 頭部改成「照片 + H1 姓名 + 一句話身分 + GitHub／LinkedIn／Email／經歷 連結」，分隔線下是故事。

**Independent Test**: 開 `/about`：H1 是姓名，頭部四個連結都正確，點 Email 送出 `email_click`（`source: "about"`），375 × 667 第一個畫面有照片與 H1。

### Tests for User Story 5 ⚠️

- [X] T062 [P] [US5] 改寫 `tests/e2e/003-about.spec.ts` 的 `003-AC1`：375 × 667 下照片與 H1 在第一個畫面；H1 等於 `profile.yml` 的 `name`；`data-testid="about-links"` 依序有 GitHub、LinkedIn、Email、「經歷 →」；GitHub、LinkedIn 有 `target="_blank"` 與 `rel` 含 `noopener`；「經歷 →」連到 `/resume`（英文版 `/en/resume`）
- [X] T063 [P] [US5] 在 `tests/e2e/003-about.spec.ts` 寫 `003-AC11`：頭部 Email 的 `href` 是 `mailto:`＋`profile.yml` 的 email；點擊後 `window.__track` 只有一筆 `{ event: "email_click", props: { source: "about" } }`（作法同 003-AC4）
- [X] T064 [P] [US5] 在 `tests/e2e/003-about.spec.ts` 寫 `003-FR1a`：`<hr>` 在頭部與故事之間；`about-story` 有 2–3 個 `<p>`，內容來自 about.md 內文

### Implementation for User Story 5

- [X] T065 [P] [US5] `content/zh/about.md`、`content/en/about.md` 的 `headline` 改寫成一句話身分（data-model.md `About.headline`），例如「前端工程師，從教育現場走到工程端」／「Frontend engineer who started out in education」
- [X] T066 [US5] 改寫 `app/components/AboutIntro.vue`，依 contracts §2 與 research R11：照片（手機在上、`md` 以上在左）、H1 `profile.name`、`<p>` headline、`<ul data-testid="about-links">`（GitHub、LinkedIn 用 `ExternalLink`，Email 用 `buildMailto` 並 `track('email_click', { source: 'about' })`；`profile.social` 找不到 `github` 或 `linkedin` 時該連結不輸出，「經歷 →」用 `NuxtLinkLocale`）、`<hr>`、故事（維持 `LazyContentRenderer hydrate-never`）；拿掉「聯絡 →」
- [X] T067 [US5] 跑 T062～T064 與 `003 頁面可以開啟` 測試，確認通過；更新 AboutIntro 開頭的中文註解

**Checkpoint**: 頭部與故事完成，可以單獨部署。

---

## Phase 11: User Story 6 - 技術專長（Priority: P2）

**Goal**: 「技術專長」條列「**類別**：技術清單」，資料來自 `data/skills.yml`，3～6 項。

**Independent Test**: `/about` 的 `#skills-title` 區塊項目數與順序和 fixture 相同，類別是 `<strong>`；英文版用 `, ` 連接。

### Tests for User Story 6 ⚠️

- [X] T068 [P] [US6] 在 `tests/unit/siteData.test.ts` 寫 `validateSkills` 測試：涵蓋 data-model.md `Skill.label`（Localized、長度）、`Skill.items`（字串或 Localized、1～12 個、每個長度上限）與檔案層級的 3～6 筆；錯誤訊息含 `data/skills.yml` 與索引
- [X] T069 [P] [US6] 在 `tests/e2e/003-about.spec.ts` 寫 `003-AC8`：讀 fixture `skills.yml` 比對項目數、順序、`<strong>` 類別；中文用「、」、英文用 `, ` 連接

### Implementation for User Story 6

- [X] T070 [US6] `modules/site-data.ts` 新增 `Skill` 型別、`validateSkills`（data-model.md `Skill.label`、`Skill.items`）與 `skills` 來源（`#skills`，`fixture: tests/fixtures/data/skills.yml`）
- [X] T071 [P] [US6] 建立 `data/skills.yml` 佔位 4 項（例如 Vue / Nuxt、TypeScript、無障礙與效能、工程實務），檔案開頭註明「待 Hannah 提供」
- [X] T072 [P] [US6] 建立 `app/composables/useSkills.ts`：讀 `#skills`，提供 `pick()` 處理字串或 Localized
- [X] T073 [US6] 建立 `app/components/SkillList.vue`（contracts §5）：`<section aria-labelledby="skills-title">`、`<h2>`、`<ul>`，依語系決定冒號與連接符號
- [X] T074 [US6] `app/pages/about.vue` 在 NowList 之後放 `<SkillList />`；`contentSources` 加 `data/skills.yml`；跑 T068、T069 確認通過

**Checkpoint**: 技術專長完成。

---

## Phase 12: User Story 7 - 寫作（Priority: P3）

**Goal**: 「寫作」依年份由新到舊列出系列文，資料來自 `data/resume.yml` 的 `writing`（與 006 共用）。

**Independent Test**: `/about` 的寫作依 2026 → 2024 排列、連結新分頁；`/__e2e/about/writing-empty` 沒有這個區塊。

### Tests for User Story 7 ⚠️

- [X] T075 [P] [US7] 在 `tests/unit/siteData.test.ts` 寫 `validateResume` 測試：涵蓋 data-model.md `Resume.years`、`Resume.writing`（沒有欄位等於 0 筆）、`WritingItem.year`、`WritingItem.title`、`WritingItem.url`（`https://`）、`WritingItem.note`（選填）；`resume.yml` 有其他未知欄位時不報錯
- [X] T076 [P] [US7] 建立 `tests/unit/about.test.ts`，寫 `sortWriting` 測試：年份新到舊、同年維持原順序、不修改原陣列
- [X] T077 [P] [US7] 在 `tests/e2e/003-about.spec.ts` 寫 `003-AC9`：順序 2026 → 2025 → 2024；每個連結 `target="_blank"`、`rel` 含 `noopener`；沒有 `note` 的那筆沒有多餘的逗號；`/__e2e/about/writing-empty` 沒有 `#writing-title`

### Implementation for User Story 7

- [X] T078 [US7] `modules/site-data.ts` 新增 `WritingItem`、`Resume` 型別、`validateResume`（data-model.md `Resume.years`、`Resume.writing`、`WritingItem.year`、`WritingItem.title`、`WritingItem.url`、`WritingItem.note`；未知欄位不報錯）與 `resume` 來源（`#resume`，`fixture: tests/fixtures/data/resume.yml`）
- [X] T079 [P] [US7] `data/resume.yml` 加 `writing` 佔位 3 筆，註明「待 Hannah 提供，006 共用」
- [X] T080 [P] [US7] 建立 `app/utils/about.ts` 的 `sortWriting`（data-model.md「Writing 排序」）
- [X] T081 [P] [US7] 建立 `app/composables/useWriting.ts`：讀 `#resume` 的 `writing`，回傳排序後的清單與 `pick()`
- [X] T082 [US7] 建立 `app/components/WritingList.vue`（contracts §6，props `items`，0 筆時不輸出），外部連結用 `ExternalLink`
- [X] T083 [US7] `app/pages/about.vue` 在 FeaturedProjects 之後放 WritingList；`contentSources` 加 `data/resume.yml`；`app/e2e/AboutVariant.vue` 加 `writing-empty`（傳空陣列）；跑 T075～T077 確認通過

**Checkpoint**: 寫作完成，006 可以直接重用 WritingList 與 `#resume`。

---

## Phase 13: User Story 8 - 演講與分享（Priority: P4）

**Goal**: 「演講與分享」依日期由新到舊列出活動、題目與連結，資料來自 `data/talks.yml`。

**Independent Test**: `/about` 新的日期在前，中文 `2026/06/29`、英文 `Jun 29, 2026`；沒有連結的那筆沒有括號；`/__e2e/about/talks-empty` 沒有這個區塊。

### Tests for User Story 8 ⚠️

- [X] T084 [P] [US8] 在 `tests/unit/siteData.test.ts` 寫 `validateTalks` 測試：涵蓋 data-model.md `Talk.date`（格式與真實日期，例如 `2026-02-30` 失敗）、`Talk.event`、`Talk.title`、`Talk.links`（`label` 長度、`url` 為 `https://`）；空陣列合法
- [X] T085 [P] [US8] 在 `tests/unit/about.test.ts` 寫 `sortTalks` 測試：日期新到舊、同一天維持原順序
- [X] T086 [P] [US8] 在 `tests/e2e/003-about.spec.ts` 寫 `003-AC10`：中英文的順序與日期格式；`<time datetime>` 是 `YYYY-MM-DD`；沒有連結的那筆沒有括號、有連結的那筆新分頁開啟；`/__e2e/about/talks-empty` 沒有 `#talks-title`

### Implementation for User Story 8

- [X] T087 [US8] `modules/site-data.ts` 新增 `Talk` 型別、`validateTalks`（data-model.md `Talk.date`、`Talk.event`、`Talk.title`、`Talk.links`）與 `talks` 來源（`#talks`，`fixture: tests/fixtures/data/talks.yml`）
- [X] T088 [P] [US8] 建立 `data/talks.yml` 佔位 2 筆，註明「待 Hannah 提供」
- [X] T089 [P] [US8] `app/utils/about.ts` 加 `sortTalks`（data-model.md「Talk 排序」）
- [X] T090 [P] [US8] 建立 `app/composables/useTalks.ts`：讀 `#talks`，回傳排序後的清單與 `pick()`
- [X] T091 [US8] 建立 `app/components/TalkList.vue`（contracts §6）：日期用 `formatLastUpdated` 與 `<time>`，連結用 `ExternalLink` 並以「、」分隔，沒有連結時不輸出括號；0 筆時不輸出
- [X] T092 [US8] `app/pages/about.vue` 在 WritingList 之後放 TalkList；`contentSources` 加 `data/talks.yml`；`app/e2e/AboutVariant.vue` 加 `talks-empty`；跑 T084～T086 確認通過

**Checkpoint**: 第二版所有區塊完成。

---

## Phase 14: Polish（第二版）

- [X] T093 `app/pages/about.vue` 依 research R15 的順序排列區塊（最新文章移到演講與分享之後）；更新 `tests/e2e/003-about.spec.ts` 的結構測試預期順序為 `about-intro-title、now-title、skills-title、projects-title、writing-title、talks-title、posts-title、services-title`
- [X] T094 [P] 更新 `docs/tech-spec.md`：第 2 節目錄樹加 `data/skills.yml`、`data/talks.yml`、`resume.yml` 的 `writing`；第 7 節 `email_click` 的 `source` 加 `about`
- [X] T095 依 quickstart.md §1 逐項把資料改壞，確認每一項都讓建置失敗，測完還原
- [X] T096 跑完整檢查：`pnpm lint`、`pnpm typecheck`、`pnpm test:unit`、`pnpm test:e2e`（含 a11y）、`pnpm generate && pnpm lhci`；把 `/about`、`/en/about` 的分數與 JS 大小記在 research R16 下方；確認正式建置沒有 `/__e2e`
- [X] T097 依 quickstart.md §4 手動檢查（375／768／1280、深淺色、鍵盤、英文版、首頁不受影響），在 quickstart.md「檢查紀錄」加一筆第二版紀錄

---

## Dependencies & Execution Order

### Phase Dependencies（第一版，已完成）

- **Setup（Phase 1）**：沒有前置；T001、T002、T003 互不相依
- **Foundational（Phase 2）**：依賴 Setup；**擋住所有故事**
  - T004 → T005 → T006 → T007
  - T008～T013 可在 T005 之後平行進行，但 T012 需要 T007
- **US1～US4（Phase 3～6）**：都只依賴 Foundational，彼此大致獨立，建議依序（P1 → P4）
- **Polish（Phase 7）**：依賴所有故事完成

### 第二版（T054～T097）

- **Phase 8 移除**：T054 先做（about.vue）；T055～T058 互不相依可平行；T059 最後驗證。**擋住第二版所有故事**
- **Phase 9**：依賴 Phase 8；T060、T061 平行
- **US5～US8（Phase 10～13）**：只依賴 Phase 9，彼此獨立，建議依序（P1 → P4）
  - `modules/site-data.ts`（T070、T078、T087）、`app/pages/about.vue`（T074、T083、T092）、`app/e2e/AboutVariant.vue`（T083、T092）、`app/utils/about.ts`（T080、T089）、`tests/unit/siteData.test.ts`（T068、T075、T084）都是同一個檔案，跨故事不能平行改
- **Phase 14**：依賴 US5～US8

### 故事之間的小依賴（第一版，已完成）

- 四個故事都會改 `app/pages/about.vue`（T023、T034、T037、T046）和 `app/e2e/AboutVariant.vue`（T024、T047）：同一個檔案，不能平行改。
- 改造 002 元件的任務（T009、T033、T036）做完後都要跑 002 的 E2E。
- `003-about.spec.ts` 的各測試是獨立的 `test()`，可以分開寫再合併。

### 故事內部順序（第一版，已完成）

測試 → 資料／函式 → 元件 → 放進 `about.vue` → 測試頁

## Parallel Example

```text
# Setup：T001、T002、T003 同時
# Foundational：T004 → T005 → T006 → T007；T008、T009、T010 在 T005 後同時；T011、T013 同時；T012 在 T007 後
# US1：T014～T018 同時寫；T019 與 T020、T021、T022 同時 → T023 → T024
# US2：T025、T026、T027 同時；T028、T030、T031、T032、T033 同時；T029 在 T028 後；T034 最後
# US3：T035 → T036 → T037
# US4：T038～T042 同時；T043 與 T044 同時 → T045 → T046 → T047
# Polish：T048、T049、T050 同時 → T051 → T052 → T053

# ── 第二版 ──
# Phase 8：T054 → T055、T056、T057、T058 同時 → T059
# Phase 9：T060、T061 同時
# US5：T062、T063、T064、T065 同時 → T066 → T067
# US6：T068、T069 同時；T070 → T071、T072 同時 → T073 → T074
# US7：T075、T076、T077 同時；T078 → T079、T080、T081 同時 → T082 → T083
# US8：T084、T085、T086 同時；T087 → T088、T089、T090 同時 → T091 → T092
# Polish：T093、T094 同時 → T095 → T096 → T097
```

## Implementation Strategy

### MVP First（只做 US1）（第一版，已完成）

1. Phase 1 Setup → Phase 2 Foundational（建置時檢查是所有內容的保護網，一定要先做）
2. Phase 3 US1：故事、最近在做的事、工作方式
3. **停下來驗證**：003-AC1、AC2、AC6 通過，Lighthouse ≥ 95，可以部署一個「只有故事」的關於我頁

### Incremental Delivery（第一版，已完成）

1. Setup + Foundational → 內容檢查、collections、測試骨架就緒
2. + US1 → 關於我的主體完成
3. + US2 → 工作之外與旅行足跡
4. + US3 → 可以找我聊的事
5. + US4 → 最新文章與精選作品（正式資料目前沒有作品，區塊會自動隱藏）
6. Polish → 無障礙、Lighthouse、quickstart 全過，003 完成

`pnpm spec:status` 會依 `tasks.md` 的勾選數顯示 003 的進度。

### 第二版

1. Phase 8 移除 → Phase 9 測試資料（必須先做，避免舊區塊和新區塊同時存在）
2. + US5 → **停下來驗證**：頭部與故事正確、003-AC1、AC11 通過，可以部署
3. + US6 → 技術專長
4. + US7 → 寫作（006 之後直接重用）
5. + US8 → 演講與分享
6. Polish → 區塊順序、無障礙、Lighthouse、quickstart 全過，003 第二版完成
