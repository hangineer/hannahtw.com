---

description: "Task list for 003 關於我"
---

# Tasks: 003 關於我

**Input**: Design documents from `specs/003-about/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**Tests**: 需要。
- 憲章 V 規定每條驗收標準都要有同名的 Playwright 測試，SDD-README 規定先寫測試再寫程式。
- 測試任務放在各故事的實作任務之前，先確認會失敗。
- spec 沒有 AC 的功能需求（FR-3、FR-1a）也寫 E2E，測試名稱用 `003-FRn`。

**Organization**: 依使用者故事分組。spec 有 3 個故事；最新文章與精選作品沒有對應的故事，另立 US4。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 認識 Hannah：故事、最近在做的事 | 故事 1；FR-1、FR-2；003-AC1、AC2、AC6 |
| US3 | 可以找我聊的事 | 故事 3；FR-8、FR-9；003-AC4 |
| US4 | 最新文章與精選作品 | FR-3、FR-4；003-AC5、AC7 |
| US5 | 頭部（姓名、身分、連結）與故事 | 故事 1；FR-1、FR-1a；003-AC1、AC11 |
| US6 | 專業技術 | 故事 1；FR-11；003-AC8 |
| US7 | 寫作 | 故事 1；FR-12；003-AC9 |
| US8 | 內外部演講 | 故事 2；FR-13；003-AC10 |

FR-10（版面）分散在各故事的元件裡，由 Polish 階段的手動檢查驗證。

## Format: `[ID] [P?] [Story] Description`

- **[P]**：可平行（不同檔案、不依賴未完成的任務）。
- **[Story]**：所屬故事（US1、US3～US8）。
- **路徑**：依 plan.md「Source Code」：
  - 程式碼在 `app/`，本地模組在 `modules/`，共用 schema 在 `schemas/`
  - 資料在 `data/`、`content/`、`locales/`
  - 測試在 `tests/`
- **設計依據的編號**：R1～R11 = research.md；§1～§9 = contracts/ui-contract.md。

---

## Phase 1: Setup（搬檔與共用文案）

**Purpose**: 003 會動到既有檔案的前置調整。每一項做完，001、002 的測試都要繼續通過。

- [X] T001 用 `git mv` 把 `app/pages/projects.vue` 搬到 `app/pages/projects/index.vue`，內容不變。新增 `app/pages/projects/[slug].vue` 暫時頁，寫法同 `app/pages/blog/[slug].vue`，開頭註解寫「暫時頁面（003），005 會取代」（R4）。確認 `tests/e2e/001-site-shell.spec.ts` 的導覽 `aria-current` 測試仍通過
- [X] T002 把 `locales/zh-TW.json`、`locales/en.json` 的 `home.now.*`（`label`、`reading`、`travel`、`learning`）搬到最上層的 `now.*`，內容不變（data-model.md「介面文案」）。同步修改 `app/components/StatusBubble.vue` 與 `tests/` 裡引用這些鍵的地方
- [X] T003 [P] 在 `lighthouserc.json` 的 `collect.url` 加 `http://localhost/en/about`（R9）

**Checkpoint**：`pnpm lint && pnpm typecheck && pnpm test:unit` 通過；跑完整 `pnpm test:e2e`，001、002 全部通過

---

## Phase 2: Foundational（所有故事共用的前置）

**Purpose**: 建置時的內容檢查、collections、頁面骨架、測試骨架。**完成前不能開始任何故事。**

### 建置時內容檢查（R5）

- [X] T004 [P] 撰寫 `tests/unit/contentValidate.test.ts`，測 `validateContent(rootDir, { fixtures })`：
  - 在暫存目錄建立假的 `content/`、`data/tags.yml`、`public/`。
  - 每條規則一個「失敗」案例，斷言錯誤訊息包含檔案路徑與欄位；另加一個「全部合法」案例。
  - about.md 的規則：
    - 欄位：data-model.md 的 `About.title`、`About.description`、`About.headline`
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
  - 欄位：符合 data-model.md 的 `About.title`、`About.description`、`About.headline`。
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
  - `definePageMeta({ contentSources })`：依 R9。
  - 資料：用 `useAsyncData` 查目前語系的 `about_*`，查不到時 `throw createError({ statusCode: 404 })`。
  - head：`useHead({ title })` 用 `About.title`，`useSeoMeta({ description })` 用 `About.description`（§1）。
  - template：先放 `<div>`，各故事再依 §1 的順序加入區塊。
- [X] T013 建立 `tests/e2e/003-about.spec.ts` 骨架：
  - 從 `tests/e2e/helpers.ts` import 共用函式。
  - 讀取 `data/services.yml` 的小工具，寫法同 002 讀 yml。
  - `test.describe` 分組：故事、可以找我聊的事、文章與作品。

**Checkpoint**：`pnpm generate` 成功；quickstart §1 的 about.md 改壞情境都會讓建置失敗；001、002 的 E2E 全部通過

---

## Phase 3: User Story 1 - 認識 Hannah：故事、最近在做的事（Priority: P1）🎯 MVP

**Goal**: 開啟 `/about` 就看到照片、一句介紹與故事，接著是最近在做的事。

**Independent Test**: 003-AC1、AC2、AC6 通過；`/about` 在只有這兩個區塊時就能部署。

### Tests for User Story 1 ⚠️

> 先寫測試、確認會失敗，再寫實作。

- [X] T014 [P] [US1] 在 `tests/unit/nowMonth.test.ts` 測 `formatNowMonth`（data-model.md「月份格式」）：
  - 一般情況：`2026-12-01` → `2026 年 12 月`／`Dec 2026`，`datetime: 2026-12`。
  - 月初：`2026-01-01` 在 `TZ=America/Los_Angeles` 下仍是 1 月（用 `vi.stubEnv` 或直接傳 Date 測 UTC）。
  - 補 0：月份不補 0。
- [X] T015 [P] [US1] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC1`：
  - 375 × 667 視窗下，照片 `<img>` 與 `<h1>` 的 `boundingBox` 下緣 ≤ 667。
  - H1 等於 `profile.yml` 的 `name`。
  - `data-testid="about-links"` 依序有 GitHub、LinkedIn、Email、「經歷 →」；GitHub、LinkedIn 有 `target="_blank"` 與 `rel` 含 `noopener`。
  - 「經歷 →」連到 `/resume`（英文版 `/en/resume`）。
- [X] T016 [P] [US1] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC2`：
  - `/about` 的 `section[aria-labelledby=now-title] li` 有三個，依序包含 fixture 的「測試新書」「測試城市」「測試主題」。
  - 每行的 `<time>` 文字依序是 `2026 年 12 月`、`2026 年 11 月`、`2026 年 9 月`，`datetime` 是 `2026-12` 等。
  - `/en/about` 是 `Dec 2026`、`Nov 2026`、`Sep 2026`。
- [X] T017 [P] [US1] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC6`：
  - `/__e2e/about/now-no-learning` 只有兩行，依序是在讀、最近去了。
  - `/__e2e/about/now-empty` 沒有 `section[aria-labelledby=now-title]`。

### Implementation for User Story 1

- [X] T019 [US1] 在 `app/utils/now.ts` 加 `formatNowMonth(date, locale)`（§8，data-model.md「月份格式」，R3），讓 T014 通過
- [X] T020 [P] [US1] 建立 `app/components/AboutIntro.vue`（§2，R2）：
  - Props：`headline`（data-model.md `About.headline`）、about 文件本身（給 ContentRenderer）。
  - 照片：`useProfile()` 的 `Profile.avatar`，手機在上、`md` 以上在左。
  - H1：`Profile.name`；下方 `<p>` 是 headline。
  - 連結列 `<ul data-testid="about-links">`：GitHub、LinkedIn 用 `ExternalLink`（`profile.social` 找不到時不輸出）、Email（T066）、「經歷 →」用 `NuxtLinkLocale`，文案沿用 `home.intro.resume`。
  - `<hr>` 之後是故事（`LazyContentRenderer hydrate-never`，R1）。
  - 樣式：只用 tokens。
- [X] T021 [P] [US1] 建立 `app/components/NowList.vue`（§3）：
  - Props：`items: NowItem[]`，0 筆時不輸出。
  - 每行用 `now.*` 文案，emoji `aria-hidden`，月份用 `formatNowMonth`，包在 `<time>`。
  - 標題用 `about.now.title`，在兩個語系檔加入這個鍵。
- [X] T023 [US1] 在 `app/pages/about.vue` 依 §1 順序放入 `AboutIntro`、`NowList`（`pickNowItems(useNow().items)`），讓 T015～T017 通過
- [X] T024 [US1] 在 `app/e2e/AboutVariant.vue` 接上 `NowList`：
  - `now-no-learning`：fixture 近況濾掉 `learning` 再 `pickNowItems`。
  - `now-empty`：傳空陣列。

**Checkpoint**：US1 的測試全部通過；`pnpm generate && pnpm lhci` 的 `/about` 四項 ≥ 95，把 JS 大小記在 research R1 下方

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

**Checkpoint**：US1、US3 的測試全部通過；首頁的 002 E2E 全部通過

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
  - 精選：4 個 `featured: true`，`order` 為 1、2、2、5，兩個 `order: 2` 的 `period` 一新一舊；1 個非精選（R8）。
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
  - `main section[aria-labelledby]` 的順序和 §1 相同。
  - 標題層級沒有跳號。
- [X] T049 [P] 在 `tests/e2e/a11y.spec.ts` 的 `PAGES` 加 `/about`、`/en/about`，深淺兩色都掃描，0 個 serious／critical
- [X] T050 [P] 更新 `docs/tech-spec.md` 第 2 節目錄樹：加 `schemas/`、`modules/content-validate.ts`、`app/pages/projects/`
- [X] T051 依 quickstart.md §1 逐項把資料改壞，確認每一項都讓建置失敗，沒有「略過檔案但建置成功」的情況，測完還原
- [X] T052 跑完整檢查：`pnpm lint`、`pnpm typecheck`、`pnpm test:unit`、`pnpm test:e2e`（跑之前確認 8787 沒被占用）、`pnpm generate && pnpm lhci`。把 `/about`、`/en/about` 的分數與 JS 大小記在 research R1 下方
- [X] T053 依 quickstart.md §4 手動檢查，包括 375、768、1280 三種寬度、深淺色、鍵盤順序，以及首頁沒有被改壞；結果寫進 quickstart.md 最後的「檢查紀錄」

---

## Phase 9: Foundational（專業技術、寫作、演講共用的測試資料與測試頁）

- [X] T060 [P] 建立 E2E 測試資料 `tests/fixtures/data/skills.yml`（4 項，至少 1 項有 `{ zh, en }` 的 item）、`tests/fixtures/data/resume.yml`（`years` 與 `writing` 3 筆，檔案順序故意是 2025、2026、2024，其中 1 筆沒有 `note`）、`tests/fixtures/data/talks.yml`（2025-12-11 有 1 個連結、2026-06-29 沒有連結，檔案順序是舊的在前）
- [X] T058 [P] `locales/zh-TW.json`、`locales/en.json`：新增 `about.intro.email`、`about.skills.title`、`about.writing.title`、`about.talks.title`（文案見 data-model.md「介面文案」）
- [X] T061 [P] `modules/e2e-fixtures.ts` 的 `E2E_VARIANTS.about` 加 `writing-empty`、`talks-empty`（contracts §9）

**Checkpoint**: 測試資料與測試頁路由就緒，各故事可以開始。

---

## Phase 10: User Story 5 - 頭部與故事（Priority: P1）🎯 MVP

**Goal**: 頭部的一句話身分、Email 連結與事件、分隔線與故事（頭部結構見 T015、T020）。

**Independent Test**: 開 `/about`：H1 是姓名，頭部四個連結都正確，點 Email 送出 `email_click`（`source: "about"`），375 × 667 第一個畫面有照片與 H1。

### Tests for User Story 5 ⚠️

- [X] T063 [P] [US5] 在 `tests/e2e/003-about.spec.ts` 寫 `003-AC11`：頭部 Email 的 `href` 是 `mailto:`＋`profile.yml` 的 email；點擊後 `window.__track` 只有一筆 `{ event: "email_click", props: { source: "about" } }`（作法同 003-AC4）
- [X] T064 [P] [US5] 在 `tests/e2e/003-about.spec.ts` 寫 `003-FR1a`：`<hr>` 在頭部與故事之間；`about-story` 有 2–3 個 `<p>`，內容來自 about.md 內文

### Implementation for User Story 5

- [X] T065 [P] [US5] `content/zh/about.md`、`content/en/about.md` 的 `headline` 改寫成一句話身分（data-model.md `About.headline`），例如「前端工程師，從教育現場走到工程端」／「Frontend engineer who started out in education」
- [X] T066 [US5] `app/components/AboutIntro.vue` 的 Email 連結：`buildMailto(profile.email)`，點擊 `track('email_click', { source: 'about' })`（contracts §2、research R2）
- [X] T067 [US5] 跑 T015、T063、T064 與 `003 頁面可以開啟` 測試，確認通過；更新 AboutIntro 開頭的中文註解

**Checkpoint**: 頭部與故事完成，可以單獨部署。

---

## Phase 11: User Story 6 - 專業技術（Priority: P2）

**Goal**: 「專業技術」條列「**類別**：技術清單」，資料來自 `data/skills.yml`，至少 1 項（2026-12-31 由 3～6 項放寬）。

**Independent Test**: `/about` 的 `#skills-title` 區塊項目數與順序和 fixture 相同，類別是 `<strong>`；英文版用 `, ` 連接。

### Tests for User Story 6 ⚠️

- [X] T068 [P] [US6] 在 `tests/unit/siteData.test.ts` 寫 `validateSkills` 測試：涵蓋 data-model.md `Skill.label`（Localized、長度）、`Skill.items`（字串或 Localized、1～12 個、每個長度上限）與檔案層級的至少 1 筆；錯誤訊息含 `data/skills.yml` 與索引
- [X] T069 [P] [US6] 在 `tests/e2e/003-about.spec.ts` 寫 `003-AC8`：讀 fixture `skills.yml` 比對項目數、順序、`<strong>` 類別；中文用「、」、英文用 `, ` 連接

### Implementation for User Story 6

- [X] T070 [US6] `modules/site-data.ts` 新增 `Skill` 型別、`validateSkills`（data-model.md `Skill.label`、`Skill.items`）與 `skills` 來源（`#skills`，`fixture: tests/fixtures/data/skills.yml`）
- [X] T071 [P] [US6] 建立 `data/skills.yml` 佔位 4 項（例如 Vue / Nuxt、TypeScript、無障礙與效能、工程實務），檔案開頭註明「待 Hannah 提供」
- [X] T072 [P] [US6] 建立 `app/composables/useSkills.ts`：讀 `#skills`，提供 `pick()` 處理字串或 Localized
- [X] T073 [US6] 建立 `app/components/SkillList.vue`（contracts §5）：`<section aria-labelledby="skills-title">`、`<h2>`、`<ul>`，依語系決定冒號與連接符號
- [X] T074 [US6] `app/pages/about.vue` 在 NowList 之後放 `<SkillList />`；`contentSources` 加 `data/skills.yml`；跑 T068、T069 確認通過

**Checkpoint**: 專業技術完成。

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

## Phase 13: User Story 8 - 內外部演講（Priority: P4）

**Goal**: 「內外部演講」依日期由新到舊列出活動、題目與連結，資料來自 `data/talks.yml`。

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

**Checkpoint**: 所有區塊完成。

---

## Phase 14: Polish（區塊順序與整體檢查）

- [X] T093 `app/pages/about.vue` 依 research R7 的順序排列區塊（最新文章移到內外部演講之後）；更新 `tests/e2e/003-about.spec.ts` 的結構測試預期順序為 `about-intro-title、now-title、skills-title、projects-title、writing-title、talks-title、posts-title、services-title`
- [X] T094 [P] 更新 `docs/tech-spec.md`：第 2 節目錄樹加 `data/skills.yml`、`data/talks.yml`、`resume.yml` 的 `writing`；第 7 節 `email_click` 的 `source` 加 `about`
- [X] T095 依 quickstart.md §1 逐項把資料改壞，確認每一項都讓建置失敗，測完還原
- [X] T096 跑完整檢查：`pnpm lint`、`pnpm typecheck`、`pnpm test:unit`、`pnpm test:e2e`（含 a11y）、`pnpm generate && pnpm lhci`；把 `/about`、`/en/about` 的分數與 JS 大小記在 research R13 下方；確認正式建置沒有 `/__e2e`
- [X] T097 依 quickstart.md §4 手動檢查（375／768／1280、深淺色、鍵盤、英文版、首頁不受影響），在 quickstart.md「檢查紀錄」加一筆紀錄

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup（Phase 1）**：沒有前置；T001、T002、T003 互不相依
- **Foundational（Phase 2）**：依賴 Setup；**擋住所有故事**
  - T004 → T005 → T006 → T007
  - T008～T013 可在 T005 之後平行進行，但 T012 需要 T007
- **US1、US3、US4（Phase 3、5、6）**：都只依賴 Foundational，彼此大致獨立，建議依序
- **Polish（Phase 7）**：依賴以上故事完成
- **Phase 9**：依賴 Phase 7；T058、T060、T061 平行
- **US5～US8（Phase 10～13）**：只依賴 Phase 9，彼此獨立，建議依序（P1 → P4）
  - `modules/site-data.ts`（T070、T078、T087）、`app/pages/about.vue`（T074、T083、T092）、`app/e2e/AboutVariant.vue`（T083、T092）、`app/utils/about.ts`（T080、T089）、`tests/unit/siteData.test.ts`（T068、T075、T084）都是同一個檔案，跨故事不能平行改
- **Phase 14**：依賴 US5～US8

### 故事之間的小依賴

- 各故事都會改 `app/pages/about.vue`（T023、T037、T046）和 `app/e2e/AboutVariant.vue`（T024、T047）：同一個檔案，不能平行改。
- 改造 002 元件的任務（T009、T036）做完後都要跑 002 的 E2E。
- `003-about.spec.ts` 的各測試是獨立的 `test()`，可以分開寫再合併。

### 故事內部順序

測試 → 資料／函式 → 元件 → 放進 `about.vue` → 測試頁

## Implementation Strategy

### MVP First（只做 US1）

1. Phase 1 Setup → Phase 2 Foundational（建置時檢查是所有內容的保護網，一定要先做）
2. Phase 3 US1：故事、最近在做的事
3. **停下來驗證**：003-AC1、AC2、AC6 通過，Lighthouse ≥ 95，可以部署一個「只有故事」的關於我頁

### Incremental Delivery

1. Setup + Foundational → 內容檢查、collections、測試骨架就緒
2. + US1 → 故事與最近在做的事
3. + US3 → 可以找我聊的事
4. + US4 → 最新文章與精選作品（正式資料目前沒有作品，區塊會自動隱藏）
5. Phase 9 → 專業技術、寫作、演講的測試資料
6. + US5 → 頭部（姓名、身分、連結）與故事，003-AC1、AC11
7. + US6 → 專業技術
8. + US7 → 寫作（006 之後直接重用）
9. + US8 → 內外部演講
10. Polish → 區塊順序、無障礙、Lighthouse、quickstart 全過，003 完成

`pnpm spec:status` 會依 `tasks.md` 的勾選數顯示 003 的進度。

---

# 2026-12-30 改版：併入經歷頁

**依據**：spec Clarifications Session 2026-12-30、FR-1、FR-1a、FR-2～FR-2b、FR-7～FR-7b、FR-8、FR-10、FR-11；003-AC1、AC3、AC4、AC12～AC16（AC2、AC6 作廢）；research R14～R21；contracts §1、§3、§6a、§7、§9。上面 T001～T097 是初版，已全部完成，不重做。

**前置**：002 tasks 的 T085～T087（服務卡片改按鈕、ServicesSection 延遲 hydrate）。本段改 `app/pages/about.vue` 的任務一律排在 002 T087 之後，並保留 `<LazyServicesSection hydrate-on-visible>` 的寫法。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US9 | 經歷併入關於我：工作經歷、社群與證照 | 故事 2；FR-2～FR-2b、FR-7～FR-7b；003-AC3、AC12、AC15 |
| US10 | 精簡頁面：拿掉近況、最新文章、「經歷 →」；區塊順序與錨點 | 故事 1、2；FR-1、FR-11；003-AC1、AC14、AC16 |
| US11 | 移除 `/resume` | FR-10；003-AC13；001 FR-2、001-AC1、AC8；007 FR-2 |

## Phase 15: Foundational（`resume.yml` 與文案）

**⚠️ US9～US11 都依賴這一段。**

- [X] T098 [P] 在 `tests/unit/siteData.test.ts` 的 `validateResume` 區塊先寫會失敗的測試：有 `years` 或 `title` 時各報一筆「已移除，請刪除這個欄位」（research R18）；刪掉舊的 `years`、`title` 正向測試
- [X] T099 改 `modules/site-data.ts` 的 `validateResume()`：`years`、`title` 出現時報 `data/resume.yml years：已移除，請刪除這個欄位`（`title` 同理），不再要求必填；`Resume` 型別拿掉這兩個欄位。其他欄位沿用現有檢查，對照 data-model.md `Resume.work`、`Resume.writing`、`Resume.volunteer`、`Resume.certifications`、`WorkItem.company`、`WorkItem.role`、`WorkItem.start`、`WorkItem.end`、`WorkItem.highlights`、`VolunteerItem.name`、`VolunteerItem.role`、`VolunteerItem.years`、`VolunteerItem.note`、`CertificationItem.name`、`CertificationItem.issuer`、`CertificationItem.date`、`CertificationItem.url` 確認規則一致（不一致時以 data-model 為準修正並補測試）；讓 T098 通過
- [X] T100 [P] `data/resume.yml` 與 `tests/fixtures/data/resume.yml` 刪掉 `years`、`title`；fixture 補一筆志工 `years: [2021, 2023, 2024, 2025]`（003-AC15）；改檔頭註解（不再提 006 經歷頁）
- [X] T101 [P] 在 `tests/unit/resume.test.ts` 先寫 `formatVolunteerYears` 會失敗的測試：`[2021, 2023, 2024, 2025]` → `2023–2025、2021`／`2023–2025, 2021`；`[2024]` → `2024`；`[2025, 2024]` → `2024–2025`；未排序的輸入結果相同（data-model.md「年份顯示」）
- [X] T102 改 `app/utils/resume.ts` 的 `formatVolunteerYears`：連續年份合併成「最小–最大」（en dash），各段由新到舊，用「、」／`, ` 連接；讓 T101 通過
- [X] T103 [P] 改 `locales/zh-TW.json`、`locales/en.json`（data-model.md「介面文案」）：新增 `about.work.title`、`about.work.present`、`about.community.title`、`about.community.volunteerOnly`、`about.community.certificationsOnly`、`about.community.verify`；`about.services.subtitle` 改成「點卡片看細節，歡迎聯繫！」與英文對應句。這一步先不刪舊鍵（`resume.*` 等在 T121 刪）

## Phase 16: User Story 9 - 經歷併入關於我（Priority: P1）🎯 MVP

**Goal**：在關於我看得到工作經歷時間軸、社群與證照。

**Independent Test**：003-AC3、AC12、AC15 通過。

### 測試（先寫、先確認失敗）

- [X] T104 [P] [US9] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC3`：從 `006-resume.spec.ts` 的 `006-AC1` 搬過來改成 `/about`、`/en/about`；`[data-testid="work-item"]` 依 `start` 新到舊、每筆 2～5 點、沒有 `end` 的那筆 `data-current="true"` 且顯示「至今」／`Present`；年月 `2023/04`／`Apr 2023`；最後一筆沒有往下的直線（FR-2a）
- [X] T105 [P] [US9] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC12`：`/about` 的 `#community-title` 是「社群與證照」，下面依序 H3「社群志工」、`volunteer-list`、H3「證照」、`certification-list`，各自新到舊，證照驗證連結新分頁 + `rel="noopener"`（搬自 `006-FR5`、`006-FR5a`）；`/__e2e/about/community-volunteer-only` 標題「社群志工」、沒有 H3；`/__e2e/about/community-empty` 沒有區塊
- [X] T106 [P] [US9] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC15`：fixture 那筆志工中文顯示「2023–2025、2021」、英文「2023–2025, 2021」

### 實作

- [X] T107 [US9] 在 `app/pages/about.vue` 故事之後加工作經歷 `<section id="experience" aria-labelledby="work-title">`：template 從 `app/pages/resume.vue` 搬過來（contracts §3），`wide:` 全部改成 `md:`，文案改用 `about.work.*`；用 `sortWork`、`formatYearMonth`
- [X] T108 [US9] 新增 `app/components/CommunityList.vue`（contracts §6a，research R14），放進 `app/pages/about.vue` 寫作之後，外層 `<section id="community" aria-labelledby="community-title">`：依 FR-7b 決定 H2 文案與是否輸出 H3；用 `sortVolunteer`、`sortCertifications`、`formatVolunteerYears`、`formatYearMonth`、`ExternalLink`；兩邊都 0 筆時不輸出
- [X] T109 [US9] 在 `modules/e2e-fixtures.ts` 的 `about` 加 `community-volunteer-only`、`community-empty`；`app/e2e/AboutVariant.vue` 對應這兩個 variant，用 T108 的 `CommunityList` 搭配 fixture 資料
- [X] T110 [US9] 跑 `pnpm test:unit` 與 `pnpm test:e2e -g "003-AC(3|12|15)"` 全部通過

## Phase 17: User Story 10 - 精簡頁面、區塊順序與錨點（Priority: P2）

**Goal**：頭部只剩三個連結；區塊依新順序；每個區塊有可分享的錨點。

**Independent Test**：003-AC1、AC14、AC16 通過。

### 測試（先寫、先確認失敗）

- [X] T111 [P] [US10] 在 `tests/e2e/003-about.spec.ts` 改寫 `003-AC1`：頭部只有 GitHub、LinkedIn、Email 三個連結，沒有連到 `/resume` 的連結；刪掉「英文版『經歷 →』連到 /en/resume」那個測試
- [X] T112 [P] [US10] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC14`，並把檔尾「003 頁面結構」測試的區塊順序改成 contracts §1（`about-intro-title`、`work-title`、`skills-title`、`projects-title`、`talks-title`、`writing-title`、`community-title`、`services-title`）；斷言沒有 `now-title`、`posts-title`
- [X] T113 [P] [US10] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC16`：開 `/about#experience`、`/en/about#talks`，該區塊 H2 的 `boundingBox().y` 大於等於導覽列高度且小於視窗高度
- [X] T114 [P] [US10] 刪掉 `tests/e2e/003-about.spec.ts` 的 `003-AC2`、`003-AC6`、`003-FR3`（最新文章）測試

### 實作

- [X] T115 [US10] 改 `app/pages/about.vue`：刪頭部「經歷 →」、`<NowList>`、`<LatestPosts>` 與對應的 `useNow`／`pickNowItems`／`useLatestPosts`；區塊依 contracts §1 排序；各 `<section>` 加 FR-11 的 `id`（共用元件的 `id` 用外層包裝或 prop 傳入，contracts §1「錨點」）；`contentSources` 改成 FR-10 的清單
- [X] T116 [US10] 錨點不被導覽列蓋住：在 `assets/css/base.css` 給 `main section[id]` 加 `scroll-margin-top`，值用導覽列高度的 token 或變數（不寫死數字；沒有變數就在 `tokens.css` 新增並同步 Figma Variables，憲章 IV）
- [X] T117 [US10] 刪 `app/components/NowList.vue`、`app/utils/now.ts` 的 `formatNowMonth`、`tests/unit/nowMonth.test.ts`；`modules/e2e-fixtures.ts` 與 `AboutVariant.vue` 刪 `now-no-learning`、`now-empty`；刪 `about.now.title` 文案
- [X] T118 [US10] 跑 `pnpm test:e2e -g "003-"` 全部通過

## Phase 18: User Story 11 - 移除 `/resume`（Priority: P3）

**Goal**：網站沒有經歷頁，導覽列四個連結。

**Independent Test**：003-AC13、001-AC1、001-AC8、007-AC1 通過。

- [X] T119 [P] [US11] 在 `tests/e2e/003-about.spec.ts` 加 `003-AC13`：`/resume`、`/en/resume` 回應 404，導覽列沒有「經歷」
- [X] T120 [P] [US11] 改其他功能的測試：`tests/e2e/001-site-shell.spec.ts`（001-AC1、AC2 四個連結；001-AC8 改用 `/travel` 與 `data/travel.yml`）、`tests/unit/lastUpdated.test.ts`（同 001-AC8）、`tests/unit/useNavState.test.ts`（沒有 `resume`）、`tests/e2e/007-i18n.spec.ts`（007-AC1 改 `/about`；hreflang 清單拿掉 `/resume`）、`tests/e2e/a11y.spec.ts`（掃描清單拿掉 `/resume`）
- [X] T121 [US11] 刪 `app/pages/resume.vue`、`tests/e2e/006-resume.spec.ts`；`app/utils/navState.ts` 拿掉 `resume`；`locales/*.json` 刪 `nav.resume`、`home.intro.resume`、`resume.*`（確認 002 T090 已把首頁改用 `home.intro.about`）；`assets/css/tokens.css` 刪 `@custom-variant wide`（先 grep 確認沒有其他地方用 `wide:`）；保留 `base.css` 的 `[data-print-hide]` 與 `tokens.css` 的列印配色（research R17）
- [X] T122 [US11] 跑 `pnpm lint && pnpm typecheck && pnpm test:unit && pnpm test:e2e` 全部通過；`pnpm generate` 後 `.output/public/resume` 不存在

## Phase 19: Polish

- [X] T123 [P] 跑 `pnpm generate && pnpm lhci`，`/about`、`/en/about` 四項 ≥ 95，把 JS bytes 寫進 research R21
- [X] T124 [P] axe：`tests/e2e/a11y.spec.ts` 的 `/about` 深淺兩色 0 個 critical 或 serious；在 `tests/e2e/focus.spec.ts` 加一個測試：只用 Tab 從 `/about` 頂端走到頁尾，焦點順序依畫面順序、每個焦點都看得見（補 006-AC4 刪掉後的空缺，憲章 II）
- [X] T125 [P] 更新 `docs/tech-spec.md`：頁面清單拿掉 `/resume`、目錄樹拿掉 `resume.vue`、`NowList.vue`，加 `CommunityList.vue`
- [ ] T126 依 `specs/003-about/quickstart.md` 跑 §1 建置時檢查（含 `work`、`years` 三列）、§4 手動檢查（時間軸、服務視窗、英文版）
- [X] T127 列出待 Hannah 提供的內容並回報：`about.md` 故事改寫（只寫動機與意義）、`resume.yml` 的真實 `work`、`volunteer`、`certifications`（含英文）；提醒工作成果要遵守憲章 VII 與 FR-2b：不寫內部系統名稱、架構細節、數據或程式碼

## Dependencies（2026-12-30 改版）

- 002 T085～T087 → 本段所有改 `about.vue` 的任務
- Foundational T098～T103 → US9、US10、US11
- US9（T104～T110）→ US10（T115 要重排 US9 加進來的區塊）→ US11（T121 刪舊文案，要等 about 不再用）
- Polish 依賴全部完成

## Implementation Strategy（2026-12-30 改版）

1. 先完成 002 T085～T087。
2. Foundational → US9（MVP：關於我看得到經歷）→ **停下來驗證** 003-AC3、AC12、AC15。
3. US10 → US11（刪 `/resume` 放最後，之前經歷頁仍可對照）→ Polish。

## Phase 20: Convergence

- [X] T128 把還指向已取代的 006 的測試名稱與註解改成 003 編號：`tests/unit/resume.test.ts`（006 FR-3、006-AC1、006 FR-5、006 FR-5a → 003 FR-2、003-AC3、003 FR-7a、003 FR-7）、`app/utils/about.ts`（「006 經歷頁共用」）、`modules/site-data.ts:95` 的註解；`tests/unit/printTokens.test.ts` 改註明依 003 research R17 保留的全站列印規則 per Constitution V (partial)
