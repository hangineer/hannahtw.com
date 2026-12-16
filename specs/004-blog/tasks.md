---

description: "Task list for 004 技術文章"
---

# Tasks: 004 技術文章

**Input**: Design documents from `specs/004-blog/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**Tests**: 需要。
- 憲章 V 規定每條驗收標準都要有同名的 Playwright 測試，SDD-README 規定先寫測試再寫程式。
- 測試任務放在各故事的實作任務之前，先確認會失敗。
- spec 沒有 AC 的功能需求（FR-3 空狀態、FR-7 複製程式碼、FR-8 相關文章、FR-10 結構化資料）也寫 E2E，測試名稱用 `004-FRn`。

**Organization**: 依 spec 的 3 個使用者故事分組。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 依標籤瀏覽文章：列表、分頁、標籤篩選、外部文章 | 故事 1；FR-1～FR-4；004-AC1、AC2、AC4（列表部分） |
| US2 | 讀文章：閱讀時間、目錄、程式碼、作者卡、相關文章、分享 | 故事 2；FR-5～FR-8、FR-13；004-AC3、AC6、AC7、AC8 |
| US3 | 只寫 Markdown 就能發布：草稿、格式檢查、SEO、sitemap | 故事 3；FR-9～FR-12、FR-14；004-AC4（頁面與 sitemap）、AC5、AC9 |

## Format: `[ID] [P?] [Story] Description`

- **[P]**：可平行（不同檔案、不依賴未完成的任務）。
- **[Story]**：所屬故事（US1～US3）。
- **路徑**：依 plan.md「Source Code」。
- **設計依據的編號**：R1～R13 = research.md；§1～§8 = contracts/ui-contract.md。

---

## Phase 1: Setup（套件與設定）

**Purpose**: 安裝新套件、調整 Nuxt Content 設定。每一項做完，001～003、009 的測試都要繼續通過。

- [X] T001 安裝 `nuxt-og-image`、`@nuxtjs/sitemap`（`pnpm add`），在 `nuxt.config.ts` 的 `modules` 註冊：`@nuxtjs/sitemap` 放在 `@nuxt/content` 之前（R7）。加 `site: { url: "https://hannahtw.com", name: "Hannah Wang" }`、`ogImage: { zeroRuntime: true }`、`sitemap: { exclude: ["/__e2e/**"] }`。確認 `pnpm generate` 成功
- [X] T002 在 `nuxt.config.ts` 的 `content.build.markdown` 設定 `toc: { depth: 3, searchDepth: 3 }` 與 `highlight`（`theme: { default: "github-dark-default", light: "github-light-default" }`，`langs` 限 `ts`、`js`、`vue`、`html`、`css`、`json`、`bash`、`yaml`、`md`）（R5）
- [X] T003 移除 `nuxt.config.ts` 的 `nitro.prerender.routes`（`/blog/sample`、`/en/blog/sample`）（R1）

**Checkpoint**：`pnpm lint && pnpm typecheck && pnpm test:unit` 通過；`pnpm generate` 成功。`001-site-shell.spec.ts`（001-AC1、AC3）與 `a11y.spec.ts` 的 `/blog/sample` 測試在 T027 前會失敗，屬預期

---

## Phase 2: Foundational（所有故事共用的前置）

**Purpose**: 共用 schema、純函式、摘要資料、文案、測試資料。**完成前不能開始任何故事。**

### Schema 與閱讀時間

- [X] T004 在 `schemas/content.ts` 新增 `blogSchema(lang)`，欄位與規則依 data-model.md 的 `BlogPost.title`、`BlogPost.description`、`BlogPost.date`、`BlogPost.tags`、`BlogPost.draft`、`BlogPost.external`。`content.config.ts` 的 blog collection 改用它，並加 `readingTime: z.number().optional()`（data-model.md `BlogPost.readingTime`）與 `sitemap: defineSitemapSchema({ name: "blog_zh" | "blog_en", filter: (e) => !e.draft && !e.external })`（data-model.md `BlogPost.sitemap`；`filter` 不能引用外部變數）（R7、R9）
- [X] T005 [P] 撰寫 `tests/unit/blog.test.ts`（先失敗）：
  - `readingMinutes`：004-AC8 的兩個例子（中文 1,000 字 + 程式碼區塊 → 3；英文 150 個單字 → 1）；程式碼區塊（```` ``` ````、`~~~`）不算；front matter、HTML 註解、連結網址不算；中文夾英文單字時兩者相加；空內文 → 1（data-model.md「規格常數」、R4）
  - `paginate`：12 篇第 1 頁 10 篇、第 2 頁 2 篇、`totalPages` 2；第 3 頁空陣列；0 篇時 `totalPages` 1、空陣列
  - `filterByTag`：回傳全部符合的文章且維持順序；不存在的標籤回傳空陣列
  - `pickRelated`：依共同標籤數、日期、`path` 排序；排除自己；含外部文章；不足 3 篇時用最新文章補；其他文章 < 3 篇時有幾篇回傳幾篇（R8）
  - `shareLinks`：LinkedIn、X 網址與 contracts §5 一致，網址與標題有編碼
- [X] T006 新增 `app/utils/blog.ts`：`PER_PAGE`、`RELATED_COUNT`、`readingMinutes`、`paginate`、`filterByTag`、`pickRelated`、`shareLinks`（data-model.md「純函式」「規格常數」），讓 T005 通過
- [X] T007 在 `nuxt.config.ts` 加 `hooks["content:file:afterParse"]`：只處理 `/blog/` 底下的檔案，依路徑判斷 `zh`／`en`，`content.readingTime = readingMinutes(file.body, lang)`（R4）。跑 `pnpm generate` 確認可以查到 `readingTime`

### 測試資料（R12、contracts §8）

- [X] T008 擴充 `tests/fixtures/content/zh/blog/`：
  - 新增 `post-e.md`～`post-l.md`（8 篇站內文章），日期 2026-01-01～2026-07-01 之間、都比 `post-a` 舊；加上原本的 a～d 共 12 篇已發布，`post-draft.md` 不變。
  - **全部**帶 `vue` 標籤：`post-b` 改成 `[vue, nuxt]`、`post-c` 改成 `[vue, a11y]`；`post-g` 用 `[vue, nuxt]`；其他新文章只有 `[vue]` 或 `[vue, a11y]`。`career` 不給任何文章。
  - 預期 `pickRelated(post-d)` = `post-b`、`post-g`（共同 2 個）、`post-c`（共同 1 個且最新）；第 2 頁是最舊的兩篇。
  - `post-d.md` 改成「豐富文章」：2 個 H2、1 個 H3、1 個 `ts` 程式碼區塊；程式碼以外的正文剛好 1,000 個中文字（閱讀時間 3 分鐘）。
  - 確認 `tests/e2e/002-home.spec.ts`、`003-about.spec.ts` 的最新文章測試仍通過（新文章都比較舊，最新 3 篇不變）
- [X] T009 [P] `tests/fixtures/content/en/blog/post-a.md` 的正文改成剛好 150 個英文單字（閱讀時間 1 分鐘）；英文維持 2 篇（002-AC10）

### 摘要資料與共用元件

- [X] T010 新增 `app/composables/useBlogIndex.ts`：`useAsyncData("blog-index-<lang>")` 取目前語系全部文章摘要（data-model.md「BlogPostSummary」），`import.meta.dev` 時含草稿、其他時候 `draft = false`；依日期新到舊、同日依 `path` 排序。語系在建立時固定，不監看（R2；理由同 `useLatestPosts` 的註解）
- [X] T011 [P] 在 `locales/zh-TW.json`、`locales/en.json` 加 `blog.*`（data-model.md「介面文案」）
- [X] T012 [P] `app/components/PostListItem.vue` 加 props `description`（顯示 `post.description`）、`headingLevel`（2 或 3，預設 3），`post.draft` 為 `true` 時加 `data-testid="draft-badge"`「草稿」（contracts §3）。首頁、關於我的輸出不變
- [X] T013 建立 `tests/e2e/004-blog.spec.ts` 骨架：讀 `fixturePosts("zh")`、`data/tags.yml`，`test.describe("004 文章列表")`、`("004 文章頁")`、`("004 發布與 SEO")` 三組

**Checkpoint**：`pnpm test:unit` 全部通過；`E2E_FIXTURES=1 pnpm generate` 成功；002、003 的 E2E 通過

---

## Phase 3: User Story 1 — 依標籤瀏覽文章（Priority: P1）🎯 MVP

**Goal**: `/blog` 列表、分頁、標籤篩選；外部文章標示並在新分頁開啟。

**Independent Test**: 用 E2E 建置開 `/blog`、`/blog/page/2`、`/blog?tag=vue`，004-AC1、AC2 與 FR-3 空狀態通過

### Tests for User Story 1

- [X] T014 [US1] 在 `tests/e2e/004-blog.spec.ts` 加（先失敗）：
  - `004-AC1`：`/blog` 10 個 `post-item`、新到舊；`pagination` 有「下一頁」；`/blog/page/2` 2 個；`.output/public/blog/page/2/index.html` 存在、`/blog/page/1/` 不存在；不執行 JS 的請求 `/blog/page/2` 含最舊兩篇標題；「上一頁」連到 `/blog`
  - `004-AC2`：`gotoHydrated("/blog")` 點標籤「Vue」→ 網址 `?tag=vue`、12 個 `post-item`、沒有 `pagination`、「Vue」有 `aria-current`；`page.reload()` 後仍是 12 篇
  - `004-FR3` 空狀態：`/blog?tag=career` 與 `/blog?tag=abc` 都顯示 `post-empty`「沒有符合的文章」、沒有分頁；標籤列依 `tags.yml` 順序列出全部標籤（含 `career`）
  - `004-AC4`（列表部分）：外部文章 `post-c` 在 `/blog` 與 `/` 都有「外部」，連結 `target=_blank`、`rel` 含 `noopener`、`href` 是原文網址
  - `004-FR2`：每個 `post-item` 有標題、`<time>`、摘要與標籤

### Implementation for User Story 1

- [X] T015 [P] [US1] 新增 `app/components/BlogTagBar.vue`：`<nav aria-label>`，「全部」+ `#tags` 全部標籤（data-model.md `Tag.id`、`Tag.name`），連到 `/blog?tag=<id>`（`NuxtLinkLocale`），目前標籤加 `aria-current="true"`（contracts §2）
- [X] T016 [P] [US1] 新增 `app/components/BlogPagination.vue`：props `page`、`totalPages`；只有 1 頁時不輸出；`rel="prev"`／`rel="next"`；第 2 頁的上一頁連 `/blog`；「第 n 頁，共 m 頁」（contracts §2）
- [X] T017 [US1] 改寫 `app/pages/blog/index.vue`：H1「文章」、BlogTagBar、sr-only H2 + `PostListItem`（`description`）列表、BlogPagination。沒有 `tag` 時顯示 `paginate(posts, 1)`；有 `tag` 時顯示 `filterByTag` 全部結果、不顯示分頁；0 篇時 `post-empty`（篩選：「沒有符合的文章」；沒有任何文章：「還沒有文章」）（FR-1～FR-3、R3、R11）
- [X] T018 [US1] 新增 `app/pages/blog/page/[page].vue`：共用 T017 的版面（抽成 `app/components/BlogList.vue` 或 layout 片段）；`page` 不是 ≥ 2 的整數或超過 `totalPages` 時 `throw createError({ statusCode: 404 })`；`useHead` title 同列表頁（R1、contracts §1）
- [X] T019 [US1] 防閃動（R3）：在 `nuxt.config.ts` 的 `app.head.script` 加一段同步 script，`location.search` 有 `tag` 參數且路徑是 `/blog` 或 `/en/blog` 時在 `<html>` 加 `data-blog-filter`；`assets/css/base.css` 加 `html[data-blog-filter] [data-testid=post-list], html[data-blog-filter] [data-testid=pagination] { visibility: hidden }`；列表頁在 `onMounted` 篩選完成後移除屬性。手動驗證見 quickstart §4
- [X] T020 [US1] 跑 `tests/e2e/004-blog.spec.ts` 的 US1 測試與 `001-site-shell.spec.ts`，全部通過

**Checkpoint**：列表頁可獨立使用；004-AC1、AC2、FR-2、FR-3、AC4（列表部分）通過

---

## Phase 4: User Story 2 — 讀文章（Priority: P2）

**Goal**: 文章頁：標題區、閱讀時間、目錄、程式碼高亮與複製、作者卡、相關文章、分享。

**Independent Test**: 直接開 `/blog/post-d`，004-AC3、AC6、AC7、AC8 與 FR-7、FR-8 通過（不需經過列表）

### Tests for User Story 2

- [X] T021 [US2] 在 `tests/e2e/004-blog.spec.ts` 加（先失敗）：
  - `004-AC8`：`/blog/post-d` 的 `reading-time` 是「3 分鐘閱讀」；`/en/blog/post-a` 是「1 min read」
  - `004-AC3`：桌機點 `toc` 的第一個 H2 項目 → 網址以 `#<id>` 結尾、該標題在視窗內；手機 `toc-mobile` 預設收合，展開後點項目同樣跳轉
  - `004-FR7`：程式碼區塊有 Shiki 的 class；點 `button[data-copy-code]`（`context.grantPermissions(["clipboard-read", "clipboard-write"])`）→ 剪貼簿是程式碼內容、按鈕顯示「已複製」
  - `004-FR8`：`author-card` 有大頭照、姓名、連到 `/about`；`related` 依序是 `post-b`、`post-g`、`post-c` 的標題，`post-c` 標示「外部」
  - `004-AC6`（桌機）：點「分享」→「複製連結」→ 剪貼簿是 `https://hannahtw.com/blog/post-d`，`role=status` 顯示「已複製連結」
  - `004-AC7`：「LinkedIn」「X」是 `target=_blank`、`rel` 含 `noopener` 的連結，`href` 的 `url` 參數是 canonical 網址；`/en/blog/post-a` 的網址是 `https://hannahtw.com/en/blog/post-a`
  - `404`：`/blog/post-c`（外部）、`/blog/not-exist` 回 404

### Implementation for User Story 2

- [X] T022 [P] [US2] 新增 `app/components/content/ProsePre.vue`：輸出 Shiki 的 `<pre>` 與 `<button type="button" data-copy-code>`「複製」（`blog.copyCode`），樣式只用 tokens（R5、contracts §4）；`assets/css/base.css` 加 `[data-theme="light"]` 時套用 Shiki 淺色變數的規則
- [X] T023 [P] [US2] 新增 `app/components/PostToc.vue`：props `links`（`body.toc.links`）、`variant: "sidebar" | "details"`；`sidebar` 是 `<aside aria-label="目錄">`、`details` 是預設收合的 `<details>`；H3 縮排；沒有項目時不輸出（contracts §4）
- [X] T024 [P] [US2] 新增 `app/components/AuthorCard.vue`：`#profile` 的大頭照（`loading="lazy"`、`alt` 為姓名）、姓名、一句介紹，連到 `/about`（R8）
- [X] T025 [P] [US2] 新增 `app/components/ShareMenu.vue`：props `url`、`title`；Reka UI `DropdownMenu`；項目「複製連結」、LinkedIn、X（`shareLinks`）；複製成功時 `role="status"` 顯示「已複製連結」約 2 秒；`navigator.share` 且 `(pointer: coarse)` 時直接呼叫系統分享面板、取消不報錯（R6、contracts §5）
- [X] T026 [US2] 改寫 `app/pages/blog/[slug].vue`：
  - 用 `queryCollection` 取這篇；找不到、有 `external`、或非 dev 的草稿時 404（R1）
  - 標題區：H1、`<time>`、`reading-time`（data-model.md `BlogPost.readingTime`）、標籤、`<LazyShareMenu hydrate-on-interaction>`（`url` = `https://hannahtw.com` + 目前語系路徑）
  - 內文 `<LazyContentRenderer hydrate-never>`；PostToc 桌機側欄（`lg` 以上 sticky）＋ 手機 `details`
  - `onMounted` 在文章容器加事件委派：點 `[data-copy-code]` 複製對應 `<pre>` 文字，按鈕暫時改成「已複製」（R5）
  - 文末 AuthorCard、相關文章（`pickRelated` + `useBlogIndex`，`PostListItem headingLevel=3`；0 篇時不輸出）
  - 草稿（只有 dev）：H1 旁「草稿」
- [X] T027 [US2] 把 `tests/e2e/001-site-shell.spec.ts`（001-AC1、AC3）、`tests/e2e/a11y.spec.ts` 的 `/blog/sample` 換成 `/blog/post-d`；`lighthouserc.json` 的 `/blog/sample` 換成 `/blog/post-d`，並加入 `/blog/page/2`、`/en/blog`（R13）。接著跑 `tests/e2e/004-blog.spec.ts` 的 US2 測試與 `001-site-shell.spec.ts`、`a11y.spec.ts`，全部通過

**Checkpoint**：文章頁可獨立使用；004-AC3、AC6、AC7、AC8、FR-7、FR-8 通過

---

## Phase 5: User Story 3 — 只寫 Markdown 就能發布（Priority: P3）

**Goal**: 格式錯誤時建置失敗、草稿只在本機出現、每篇有 SEO 資料與 OG 圖、sitemap 正確。

**Independent Test**: Vitest 的 004-AC9 通過；E2E 的 004-AC4（頁面、sitemap）、AC5、FR-9、FR-10 通過

### Tests for User Story 3

- [X] T028 [P] [US3] 在 `tests/unit/contentValidate.test.ts` 加文章案例（先失敗），每條規則一個失敗案例並斷言訊息含檔案路徑與欄位：
  - `004-AC9`：`tags: [vuejs]` → 訊息含 `content/zh/blog/<檔名>.md` 與 `vuejs`（data-model.md `BlogPost.tags`、`Tag.id`）
  - data-model.md 的 `BlogPost.title`、`BlogPost.description`、`BlogPost.date`、`BlogPost.draft`、`BlogPost.external`（`http://` 失敗）
  - data-model.md「BlogPost」的檔名規則、內文規則（站內文章不可空白、不可有 H1；外部文章內文可空白）
  - 全部合法的案例；`fixtures: true` 時改檢查 `tests/fixtures/content/`
- [X] T029 [US3] 在 `tests/e2e/004-blog.spec.ts` 加（先失敗）：
  - `004-AC4`（頁面與 sitemap）：`.output/public/blog/post-c/` 不存在；`/sitemap.xml` 不含 `post-c`
  - `004-AC5`：`.output/public/blog/post-draft/` 不存在；`/blog` 與 `/blog?tag=vue` 沒有「測試草稿」；`/sitemap.xml` 不含 `post-draft`、`/__e2e/`；含 `/blog/post-d` 與 `/en/blog/post-a`
  - `004-FR9`：`/blog/post-d` 的 title 是「<標題> · Hannah Wang」、`meta[name=description]` 是 `description`、`og:type` 是 `article`、`og:image` 指到的 PNG 回 200
  - `004-FR10`：`script[type="application/ld+json"]` 解析後 `@type` 是 `BlogPosting`，`headline`、`datePublished`、`url`、`inLanguage`、`author.name` 正確
  - `004-AC9`：在暫存目錄建立假的 `content/zh/blog/bad.md`（`tags: [vuejs]`）與 `data/tags.yml`，呼叫 `validateContent(dir, { fixtures: false })`，斷言錯誤訊息包含 `content/zh/blog/bad.md` 與 `vuejs`（憲章 V：每條驗收標準都有 Playwright 測試；細節由 T028 的 Vitest 測）

### Implementation for User Story 3

- [X] T030 [US3] 在 `modules/content-validate.ts` 加 `checkBlog(root, base, lang, tagIds, errors)`（R9）：用 `blogSchema(lang)` 檢查 data-model.md 的 `BlogPost.title`、`BlogPost.description`、`BlogPost.date`、`BlogPost.tags`（每個 id 在 tags.yml，訊息 `tags[i]：<id> 不在 data/tags.yml`）、`BlogPost.draft`、`BlogPost.external`；檔名與內文規則（data-model.md「BlogPost」）；E2E 建置讀 `tests/fixtures/content/`。讓 T028 通過
- [X] T031 [P] [US3] 新增 `app/components/OgImage/Default.takumi.vue`（tech-spec 第 9 節版型：深海藍底、左上頁面類型、中央標題、左下姓名與 hannahtw.com，1200×630；顏色在建置時從 `assets/css/tokens.css` 讀取：把 `modules/travel-map.ts` 的 `readTokenColors` 做法抽成共用函式，以 props 或設定傳給版型，元件裡不寫任何色碼）。`nuxt.config.ts` 的 `fonts.families` 中 Noto Sans TC 加 `global: true`、`ogImage.fontSubsets` 加繁體中文子集（R7）。確認網頁的字型請求沒有變多（R13）
- [X] T032 [US3] 在 `app/pages/blog/[slug].vue` 加 `useSeoMeta({ title, description, ogType: "article" })`、`defineOgImage("Default", { title, description, type })`（nuxt-og-image 7 的新名稱，R7）、`useHead` 的 `application/ld+json`（`BlogPosting`，contracts §6）；列表頁 `useHead` title「文章」
- [X] T033 [US3] 確認 `pnpm dev` 時草稿出現在 `/blog` 並有「草稿」、文章頁可開；`E2E_FIXTURES=1 pnpm generate` 後沒有草稿（FR-12、quickstart §4）
- [ ] T034 [US3] 跑 `pnpm test:unit` 與 `tests/e2e/004-blog.spec.ts` 的 US3 測試，全部通過；記錄加入 OG 圖前後的 `pnpm generate` 時間到 `specs/004-blog/research.md` R7

**Checkpoint**：004-AC4、AC5、AC9、FR-9、FR-10 通過

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T035 [P] 在 `tests/e2e/a11y.spec.ts` 的頁面清單加 `/blog/page/2`、`/blog?tag=vue`、`/en/blog`、`/en/blog/post-a`，深淺兩色 axe 0 個嚴重或重大問題（含程式碼區塊對比，R5）
- [ ] T036 跑 `pnpm lhci`：`/blog`、`/blog/page/2`、`/en/blog`、`/blog/post-d` 四項 ≥ 95、JS ≤ 153,600 bytes；實測數字記到 `specs/004-blog/research.md` R13
- [ ] T037 依 quickstart §1 逐項改壞資料，確認建置失敗且訊息正確，測完還原；依 §2 檢查建置輸出
- [ ] T038 依 quickstart §4 手動檢查：直接開篩選連結不閃動、手機系統分享面板、程式碼深淺色、鍵盤 Tab 順序與分享選單的方向鍵／Esc、375／768／1280 深淺兩色截圖、OG 圖中文顯示；結果記在 `specs/004-blog/quickstart.md`「檢查紀錄」
- [ ] T039 [P] 更新 `docs/tech-spec.md`：第 2 節目錄樹（`app/pages/blog/`、`OgImage/`、`useBlogIndex`、`utils/blog.ts`）、第 4 節技術選型加 `@nuxtjs/sitemap`
- [ ] T040 跑完整 `pnpm lint && pnpm typecheck && pnpm test:unit && pnpm test:e2e`，001、002、003、009 與 004 全部通過

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → 各故事 → Phase 6**。
- **US1、US2、US3 都只依賴 Phase 2**，可以任意順序；建議依優先順序做。US3 的 T032 改的是 US2 的 `[slug].vue`，若 US2 還沒做，T032 等 T026 完成。
- 故事內：測試 → 元件（[P]）→ 頁面 → 跑測試。
- 同一檔的任務依序：`nuxt.config.ts`（T001 → T002 → T003 → T007 → T019 → T031）、`app/pages/blog/[slug].vue`（T026 → T032）、`tests/e2e/004-blog.spec.ts`（T013 → T014 → T021 → T029）。

### Parallel Opportunities

```text
Phase 2：T005、T009、T011、T012 同時；T004 → T007；T006 在 T005 後
US1：T015、T016 同時 → T017 → T018、T019 → T020
US2：T022、T023、T024、T025 同時 → T026 → T027
US3：T028、T031 同時 → T030 → T032 → T033、T034
Polish：T035、T039 同時
```

## Implementation Strategy

1. **MVP**：Phase 1、2 加上 US1。文章列表可以使用（文章頁還是 404）。
2. **加上 US2**：文章頁。完成後才算達到 PRD 的 F07。
3. **加上 US3**：格式檢查、SEO、sitemap。
4. **Phase 6**：無障礙、效能、文件。
5. 不 commit，由 Hannah 自己處理。
