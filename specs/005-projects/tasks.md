---

description: "Task list for 005 作品集"
---

# Tasks: 005 作品集

**Input**: Design documents from `specs/005-projects/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**Tests**: 需要。
- 憲章 V 規定每條驗收標準都要有同名的 Playwright 測試，SDD-README 規定先寫測試再寫程式。
- 測試任務放在各故事的實作任務之前，先確認會失敗。
- 只有建置失敗的部分（AC9 後半、AC11 後半、AC12）用 Vitest 測 `validateContent`，E2E 另外用暫存資料夾呼叫 `validateContent`（同 004-AC9）。

**Organization**: spec 有 2 個使用者故事；內容格式檢查是兩個故事的前置，放在 Phase 2。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 招募方快速看作品：列表、類別篩選、技術標籤連結、空狀態 | 故事 1；FR-1～FR-4、FR-9；005-AC1、AC4、AC7～AC10、AC14 |
| US2 | 技術同好讀作品背後的挑戰與解法：詳細頁、連結、上一個／下一個、分享圖 | 故事 2；FR-5～FR-7、FR-10；005-AC2、AC3、AC5、AC6、AC11、AC13 |

## Format: `[ID] [P?] [Story] Description`

- **[P]**：可平行（不同檔案、不依賴未完成的任務）。
- **[Story]**：所屬故事（US1、US2）。
- **路徑**：依 plan.md「Source Code」。
- **設計依據的編號**：R1～R10 = research.md；§1～§7 = contracts/ui-contract.md。

---

## Phase 1: Setup（文案與共用 script）

**Purpose**: 不新增套件。準備文案，並把 004 的篩選前隱藏 script 一般化。做完 001～004、009 的測試都要繼續通過。

- [X] T001 [P] 在 `locales/zh-TW.json`、`locales/en.json` 加 `projects` 的全部 key（data-model.md「新增文案」）；英文 `projects.description` 先用 data-model 的暫定文字
- [X] T002 把 `app/utils/blog.ts` 的 `BLOG_FILTER_SCRIPT` 改成 `LIST_FILTER_SCRIPT`：路徑是 `/blog`（有 `tag`）或 `/projects`（有 `category`）時，在 `<html>` 加 `data-list-filter`；`nuxt.config.ts` 改用新名稱；`assets/css/base.css` 的 `data-blog-filter` 改成 `data-list-filter`，並加上 `[data-testid="project-list"]`、`[data-testid="project-empty"]`；`app/components/BlogIndex.vue` 移除屬性時改用新名稱（R3）。跑 `tests/e2e/004-blog.spec.ts` 確認 004 仍通過

---

## Phase 2: Foundational（兩個故事共用的前置）

**Purpose**: 純函式、內容格式檢查、測試資料、摘要資料。完成前不能開始任何故事。

### 純函式（先寫測試）

- [X] T003 [P] 在 `tests/unit/project.test.ts` 加測試（先失敗）：`parseCategory`（合法 id、不合法、陣列、undefined）、`filterByCategory`（沒有類別回傳全部；多類別作品在兩種篩選都出現，AC7）、`neighbors`（中間、第一個沒有 prev、最後一個沒有 next、找不到路徑）
- [X] T004 [P] 在 `tests/unit/blog.test.ts` 加 `tagsWithPosts` 測試（先失敗）：含外部文章的標籤、沒有文章的標籤不在集合裡
- [X] T005 在 `app/utils/project.ts` 加 `parseCategory`、`filterByCategory`、`neighbors`；在 `app/utils/blog.ts` 加 `tagsWithPosts`（data-model.md「純函式」）。讓 T003、T004 通過

### 內容格式檢查（005-AC12、research R6）

- [X] T006 [P] 在 `tests/unit/contentValidate.test.ts` 的作品案例加（先失敗）：4 個 H2 齊全時沒有錯誤；缺 `## 技術挑戰與解法` 時訊息含檔案與「缺少「## 技術挑戰與解法」」；順序錯、多一個 H2、有 H1 時各一個案例；程式碼區塊裡的 `## ` 不算；英文版用英文標題。同時把這個檔案既有的作品測試內文改成有 4 個 H2，讓舊案例繼續通過
- [X] T007 在 `schemas/content.ts` 加 `PROJECT_SECTIONS: Record<Lang, readonly string[]>`（data-model.md「Project」內文規則）；`modules/content-validate.ts` 的 `checkProjects` 加段落檢查（訊息格式見 contracts §6），去掉 HTML 註解與程式碼區塊後再找 H1、H2。讓 T006 通過

### 測試資料（R9、contracts §7）

- [X] T008 [P] 改寫 `tests/fixtures/content/zh/projects/fixture-{a..e}.md` 與 `tests/fixtures/content/en/projects/fixture-{a..e}.md`：內文改成 4 個 H2（各一兩句，fixture-a 的「技術挑戰與解法」下加一個 H3 與一段清單）；類別依 contracts §7（Project.category，data-model.md）；fixture-a 的 `tech: [vue, career]`、`cover: /images/fixtures/project-a`（Project.tech、Project.cover，data-model.md）；fixture-e 的 `order` 從 0 改成 6（Project.order，data-model.md；讓 005-AC5 能照原文測）；其他作品的 `coverAlt`、`order`、`period` 不動（003 測試依賴）
- [X] T009 [P] 新增 `tests/fixtures/public/images/fixtures/project-a.avif`、`.webp`、`.jpg`（640×360 的單色小圖，用 tokens 的顏色）
- [X] T010 `modules/e2e-fixtures.ts`：E2E 建置時把 `tests/fixtures/public` 加進 `nuxt.options.nitro.publicAssets`；`E2E_VARIANTS` 加 `projects: ["empty"]`、`PAGES` 加 `projects: "app/e2e/ProjectsVariant.vue"`（R8、R9）。`modules/content-validate.ts` 在 `fixtures: true` 時檢查封面檔案也找 `tests/fixtures/public/`。跑 `E2E_FIXTURES=1 pnpm generate` 確認建置成功、`.output/public/images/fixtures/project-a.jpg` 存在；正式 `pnpm generate` 沒有這個檔案

### 摘要資料

- [X] T011 新增 `app/composables/useProjectIndex.ts`（R2）：語系在 setup 時固定、key `project-index-${lang}`、不 watch；select data-model.md「ProjectSummary」的欄位（含 `Project.category`）；依 `compareProjects` 排序；回傳 `{ projects }`。`app/components/ProjectCard.vue` 的 `ProjectSummary` 型別加 `category: string[]`，`useFeaturedProjects` 的 select 一併加上 `category`

**Checkpoint**: `pnpm test:unit` 全過；`E2E_FIXTURES=1 pnpm generate` 成功；001～004、009 的 E2E 仍通過（003 的作品卡片斷言不受影響）。

---

## Phase 3: User Story 1 — 招募方快速看作品（Priority: P1）🎯 MVP

**Goal**: `/projects` 列出全部作品，可依類別篩選（網址同步），技術標籤有文章時連到文章列表，沒有作品時有空狀態。

**Independent Test**: `E2E_FIXTURES=1` 建置後開 `/projects`，5 張卡片依 A → B → C → D → E 排列；選「社群」剩 B、C，網址 `?category=community`，重新整理後保留。

### Tests for User Story 1

- [X] T012 [US1] 新增 `tests/e2e/005-projects.spec.ts` 的列表測試（先失敗），選取方式依 contracts §2、§3：
  - `005-AC1` 選「社群」→ 只有 fixture-b、fixture-c，網址 `?category=community`；重新整理後仍是「社群」選取、2 張卡片
  - `005-AC4` 每張卡片的封面 `img` 有 `alt`（等於 coverAlt）且 `loading="lazy"`
  - `005-AC7` fixture-b 在「工作」與「社群」都出現
  - `005-AC8` 開 `/projects?category=unknown` → 5 張卡片，「全部」為選取狀態
  - `005-AC9`（畫面部分）fixture-a 卡片的「Vue」是連到 `/blog?tag=vue` 的連結，「職涯」不是連結（英文版「Career」）；英文版連到 `/en/blog?tag=vue`
  - `005-AC10` 「設計」按鈕存在；選「設計」→ `project-empty` 顯示「這個類別還沒有作品」，網址 `?category=design`
  - `005-AC14` 開 `/__e2e/projects/empty` → 「還沒有作品」，4 個類別按鈕仍在；選「工作」→「這個類別還沒有作品」
  - `005-FR1` 列表順序 A → B → C → D → E；`005-FR4` 1280 寬 3 欄、768 寬 2 欄、375 寬 1 欄（比較卡片的 `boundingBox().y`）
- [X] T013 [P] [US1] 在 `tests/e2e/005-projects.spec.ts` 加 `005-AC9`（建置失敗部分）：同 004-AC9 的做法，在暫存資料夾寫一個 `tech: [vuejs]` 的作品，呼叫 `validateContent`，錯誤訊息含檔案路徑與 `vuejs`

### Implementation for User Story 1

- [X] T014 [P] [US1] `app/components/ProjectCard.vue`：加 prop `linkedTags?: ReadonlySet<string>`（預設空集合）；技術標籤在集合裡時用 `NuxtLinkLocale` 連到 `{ path: '/blog', query: { tag } }`，否則是 `<span>`（R4、contracts §3）。連結與非連結的樣式要分得出來（連結有底線或 hover 狀態），只用 tokens。更新檔案開頭的註解
- [X] T015 [P] [US1] `app/components/FeaturedProjects.vue`（關於我頁）：加 `linkedTags` prop 轉給 `ProjectCard`；`app/pages/about.vue` 呼叫 `useBlogIndex()`，把 `tagsWithPosts(posts)` 傳進去（元件本身維持同步，不在裡面查資料）
- [X] T016 [US1] 新增 `app/components/ProjectIndex.vue`（R3、R8、contracts §2）：props `projects: ProjectSummary[]`、`linkedTags`；Reka UI `ToggleGroupRoot`（`type="single"`、`aria-label` 為 `projects.filterLabel`）+「全部」與 `PROJECT_CATEGORIES` 4 個 `ToggleGroupItem`；空值時保留原選取；選取時 `router.replace`（全部時移除 `category`）；`onMounted` 後才用 `parseCategory(route.query.category)` 套用篩選並移除 `data-list-filter`；sr-only H2 + `ul data-testid="project-list"`（grid：1／`md:` 2／`lg:` 3 欄）；0 個時 `p data-testid="project-empty"`（沒有任何作品且是全部：`projects.empty`；其他：`projects.emptyCategory`）。實際輸出的 ARIA 屬性記到 research R3
- [X] T017 [US1] 改寫 `app/pages/projects/index.vue`：`definePageMeta({ contentSources })`；H1 `projects.title`；`useProjectIndex()`、`useBlogIndex()` → `ProjectIndex`；`useHead({ title })`、`useSeoMeta({ description: projects.description })`
- [X] T018 [P] [US1] 新增 `app/e2e/ProjectsVariant.vue`：variant `empty` 時渲染 `ProjectIndex`，`projects` 為空陣列（參考 `app/e2e/AboutVariant.vue` 的寫法）
- [X] T019 [US1] 跑 `tests/e2e/005-projects.spec.ts` 的 US1 測試與 `tests/e2e/003-about.spec.ts`，全部通過

**Checkpoint**: 列表可用；詳細頁還是暫時頁。

---

## Phase 4: User Story 2 — 讀作品背後的挑戰與解法（Priority: P2）

**Goal**: `/projects/<slug>` 依固定順序顯示封面、資訊列、4 段內文、連結、上一個／下一個，並有自己的 title、description、分享圖。

**Independent Test**: 開 `/projects/fixture-b`：有 4 個 H2 段落與「連結」，上一個是 fixture-a、下一個是 fixture-c；`og:image` 是預設圖。開 `/projects/fixture-a`：`og:image` 是 `project-a.jpg`。

### Tests for User Story 2

- [X] T020 [US2] 在 `tests/e2e/005-projects.spec.ts` 加詳細頁測試（先失敗），選取方式依 contracts §4、§5：
  - `005-AC2` 5 個作品的詳細頁都依序有 H2「背景」「我的角色」「技術挑戰與解法」「成果」（英文版用英文標題，至少測 1 頁）
  - `005-AC3` 「連結」區塊的每個連結 `target="_blank"`、`rel` 含 `noopener`
  - `005-AC5` fixture-b 的上一個連到 fixture-a、下一個連到 fixture-c；fixture-a 沒有上一個；最後一個 fixture-e 沒有下一個
  - `005-AC6` 在列表選「社群」後點 fixture-c 的名稱，詳細頁的上一個是 fixture-b、下一個是 fixture-d（全部作品的順序，不是篩選後的順序）
  - `005-AC11` 每個詳細頁都有「連結」H2 與至少 1 個連結；建置失敗部分：暫存資料夾寫一個沒有 `links` 的作品，`validateContent` 的錯誤含檔案路徑與 `links`
  - `005-AC12` 暫存資料夾寫一個缺 `## 技術挑戰與解法` 的作品，`validateContent` 的錯誤含檔案路徑與該標題
  - `005-AC13` fixture-a 的 `og:image` 是 `https://hannahtw.com/images/fixtures/project-a.jpg`，fixture-b 是 `https://hannahtw.com/og-default.png`；兩個檔案都回 200
  - `005-FR10` 詳細頁 title「測試作品 B · Hannah Wang」、description 等於 summary；不存在的 slug 回 404

### Implementation for User Story 2

- [X] T021 [US2] `nuxt.config.ts` 的 `content:file:afterParse` hook：collection 是 `projects_zh`／`projects_en` 時，若 `public/<cover>.jpg`（E2E 建置時也找 `tests/fixtures/public/`）存在，寫入 `content.ogImage = "<cover>.jpg"`；`content.config.ts` 的作品 schema `.extend({ ogImage: z.string().optional() })`（data-model.md `Project.ogImage`、research R7）
- [X] T022 [US2] 改寫 `app/pages/projects/[slug].vue`（R5、contracts §4）：
  - 語系在 setup 時固定，`queryCollection(...).path(...).first()`；找不到時 `throw createError({ statusCode: 404, fatal: true })`
  - 封面 `<picture>`（avif + webp，`alt` = `Project.coverAlt`，`fetchpriority="high"`，不延遲載入）→ H1 → `<dl data-testid="project-meta">`（期間 `Project.period`、角色 `Project.role`、技術 `Project.tech`：連結規則同 ProjectCard，用 `tagsWithPosts(useBlogIndex())`）→ `<div data-testid="project-body">` 內 `LazyContentRenderer hydrate-never` → 「連結」section（`Project.links`，`ExternalLink` + sr-only `common.newTab`）→ `<nav data-testid="project-nav">`（`neighbors(useProjectIndex().projects, path)`，`rel="prev"`／`rel="next"`）
  - `useHead({ title })`、`useSeoMeta({ description: summary, ogImage: ogImageUrl(site.url, ogImage) })`
  - `definePageMeta({ contentSources: ["data/tags.yml", "content/{locale}/projects/", "content/{locale}/blog/"] })`
- [X] T023 [US2] 在 `assets/css/base.css` 讓作品內文沿用 `.post-body` 的排版（給 `project-body` 加 `post-body` class 即可，不新增規則；如需調整只用 tokens）
- [X] T024 [US2] 跑 `tests/e2e/005-projects.spec.ts` 全部測試，全部通過

**Checkpoint**: 005 的 14 條驗收標準都有通過的測試。

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T025 [P] 在 `tests/e2e/a11y.spec.ts` 的頁面清單加 `/projects`、`/projects?category=community`、`/projects/fixture-a`、`/en/projects`、`/en/projects/fixture-b`、`/__e2e/projects/empty`，深淺兩色 axe 0 個嚴重或重大問題
- [X] T026 [P] `lighthouserc.json` 加 `http://localhost/projects/fixture-a`、`http://localhost/en/projects`；跑 `pnpm lhci`，四項 ≥ 95、JS ≤ 153,600 bytes，實測數字記到 research R10（拿掉篩選後 005 的頁面都在上限內；只剩 `/blog/page/2` 超過，005 之前就已超過，屬於 004）
- [X] T027 依 quickstart §2 逐項改壞資料確認建置失敗訊息、§3 檢查建置輸出（正式建置沒有 `images/fixtures/`、`/__e2e/`），測完還原
- [ ] T028 依 quickstart §4 手動檢查（鍵盤操作、375／768／1280 深淺兩色截圖、分享圖預覽），結果記在 `specs/005-projects/quickstart.md`「檢查紀錄」
- [X] T029 [P] 更新 `docs/tech-spec.md` 第 2 節目錄樹（`app/pages/projects/`、`ProjectIndex`、`useProjectIndex`、`app/e2e/ProjectsVariant.vue`、`tests/fixtures/public/`）
- [X] T030 跑完整 `pnpm lint && pnpm typecheck && pnpm test:unit && pnpm test:e2e`，001～005、009 全部通過

---

## Phase 6: 拿掉類別篩選、JS 回到上限內（2026-12-17）

**Purpose**: T026 量到 11 頁 JS 超過 153,600 bytes。Hannah 決定上限不變、拿掉類別篩選（spec Clarifications 2026-12-17、research R3、R10）。

- [X] T031 量 005 前後差異：用 HEAD 建基準、比較入口 chunk 的模組大小，找出 ToggleGroup（約 +6.3 KB 未壓縮）是主因；試過全站合併共用 chunk，結果更糟，已還原（research R10）
- [X] T032 更新 spec（FR-1～FR-3、FR-5、005-AC1、AC6、AC14 改寫；AC7、AC8、AC10 刪除）、plan、research R2、R3、R5、R8～R10、data-model、contracts §1～§4、§7、quickstart、`docs/tech-spec.md`
- [X] T033 `ProjectIndex.vue` 移除 ToggleGroup、網址同步與「這個類別還沒有作品」；`ProjectCard.vue` 加 `showCategory`（`data-testid="project-category"`）；移除 `parseCategory`、`filterByCategory` 與其測試、文案 `projects.filterLabel`、`projects.all`、`projects.emptyCategory`；`LIST_FILTER_SCRIPT`／`data-list-filter` 還原成 004 的 `BLOG_FILTER_SCRIPT`／`data-blog-filter`
- [X] T034 不 hydrate：`/projects` 用 `<LazyProjectIndex hydrate-never>`；詳細頁畫面抽成 `ProjectDetail.vue`，頁面用 `<LazyProjectDetail hydrate-never>`；關於我用 `<LazyFeaturedProjects hydrate-never>`，有文章的標籤改在 `useFeaturedProjects` 裡只查 `tags`
- [X] T035 E2E：005-AC1 改測卡片類別（中英文、關於我不顯示）、AC6 改成從列表點進、AC14 只測「還沒有作品」；刪除 AC7、AC8、AC10；a11y 移除 `/projects?category=community`
- [X] T036 `tests/e2e/002-home.spec.ts` 與 002 文件配合新文案「Resume →」（`home.intro.resume` 由 Hannah 改的文案）

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → US1 → US2 → Phase 5**。
- US2 的上一個／下一個只依賴 Phase 2 的 `useProjectIndex`，但 `005-AC6` 要從列表點進詳細頁，所以 US2 的測試要等 US1 完成才會全部通過。
- 同一檔的任務依序：`nuxt.config.ts`（T002 → T021）、`modules/content-validate.ts`（T007 → T010）、`tests/e2e/005-projects.spec.ts`（T012 → T013 → T020）、`app/utils/blog.ts`（T002 → T005）。

### Parallel Opportunities

```text
Phase 1：T001、T002 同時
Phase 2：T003、T004、T006、T008、T009 同時 → T005、T007 → T010 → T011
US1：T012、T013 → T014、T015、T018 同時 → T016 → T017 → T019
US2：T020 → T021 → T022 → T023 → T024
Polish：T025、T026、T029 同時
```

## Implementation Strategy

1. **MVP**：Phase 1、2 加上 US1。作品列表可以使用，詳細頁仍是暫時頁。
2. **加上 US2**：詳細頁。完成後才算達到 PRD 的 F04、F05。
3. **Phase 5**：無障礙、效能、文件。
4. 正式內容目前沒有作品，上線後會顯示「還沒有作品」，直到 Hannah 加入作品 Markdown 與封面圖。
5. 不 commit，由 Hannah 自己處理。
