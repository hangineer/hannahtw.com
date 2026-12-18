# Implementation Plan: 005 作品集

**Branch**: `005-projects` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-projects/spec.md`

## Summary

做作品列表頁 `/projects`（卡片顯示類別、技術標籤連到文章）與作品詳細頁 `/projects/[slug]`（資訊列、固定 4 段內文、連結、上一個／下一個、分享圖），取代 001、003 的暫時頁。

技術做法：
- **一份摘要資料**：`useProjectIndex()` 在建置時取得目前語系全部作品的摘要，寫進 payload。上一個／下一個用純函式處理，瀏覽器端不呼叫 `queryCollection`（R2，同 004）。
- **類別**：不提供篩選，卡片上顯示類別（2026-12-17 修訂：ToggleGroup 讓全站 JS 超過上限，R3）。
- **不 hydrate**：作品列表、詳細頁畫面、關於我的精選作品都沒有互動，用 `hydrate-never`，不下載元件 JS（R10）。
- **技術標籤連結**：從 `useBlogIndex()` 算出有文章的標籤，傳給 `ProjectCard`（R4）。
- **固定 4 段內文**：作者在 Markdown 寫 4 個 H2，content-validate 在建置時檢查（R6、005-AC12）。
- **分享圖**：建置時檢查 `public/<cover>.jpg`，有就用，沒有用全站預設圖（R7，沿用 004 的 `ogImageUrl`）。
- **不新增套件**。

## Technical Context

**Language/Version**: TypeScript 5（strict），Node 24，pnpm 12（同 001～004）

**Primary Dependencies**: 沿用 Nuxt 4.7、@nuxt/content 3.17、@nuxtjs/i18n 10.8、reka-ui 2.12、Tailwind CSS 4.3、zod 3.25、@nuxtjs/sitemap 9.4。不新增套件

**Storage**: 無後端。建置時讀 `content/{zh,en}/projects/*.md`、`content/{zh,en}/blog/*.md`（技術標籤連結）、`data/tags.yml`；E2E 讀 `tests/fixtures/content/` 與 `tests/fixtures/public/`

**Testing**: Vitest 測 `neighbors`、`tagsWithPosts` 與 content-validate 的段落檢查（005-AC12）。Playwright 測 005-AC1～AC14（AC14 用 `/__e2e/projects/empty`）。axe（深淺兩色）與 Lighthouse CI

**Target Platform**: 靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**Project Type**: 靜態網站（單一 Nuxt 專案，無後端）

**Performance Goals**: Lighthouse 手機四項 ≥ 95；LCP ≤ 2.5 s；CLS ≤ 0.1；每頁 JS ≤ 153,600 bytes

**Constraints**:
- 瀏覽器端不能呼叫 `queryCollection`（008 FR-7a）。
- 只用 tokens；文案放 `locales/`；互動元件用 Reka UI。
- 在職專案的內容限制靠人工檢查（憲章 VII）。

**Scale/Scope**：2 個頁面（中英兩版）；新增 2 個元件（`ProjectIndex`：列表，列表頁與 E2E 測試頁共用；`ProjectDetail`：詳細頁畫面）、修改 `ProjectCard`；1 個 composable；2 個純函式；擴充 content-validate、afterParse hook、e2e-fixtures 模組；驗收標準 11 條（AC7、AC8、AC10 已刪除）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 檢查 | 結果 |
|---|---|---|
| I. 規格優先 | spec 已 clarify（Session 2026-12-11、2026-12-16：段落寫法、分享圖、0 個作品）。沒有待確認事項 | ✅ |
| II. 無障礙 | 空狀態是文字；標題 H1 → H2 不跳號；外部連結有新分頁提示；技術標籤可點與不可點的樣式不同；axe 深淺兩色 | ✅ |
| III. 效能 | 詳細頁內文 `hydrate-never`；詳細頁封面不延遲載入（LCP），列表卡片延遲載入；LHCI 實測（R5、R10） | ✅（需實測） |
| IV. 設計系統 | 只用 tokens；沿用 `ProjectCard` 樣式 | ✅ |
| V. 測試 | 005-AC1～AC14（AC7、AC8、AC10 已刪除）都有 Playwright 測試；AC14 用 E2E 測試頁，同 002、003 的做法 | ✅ |
| VI. 內容與程式分離 | 新作品只加 Markdown 與圖片；段落、類別、標籤錯誤時建置失敗；文案在 `locales/` | ✅ |
| VII. 隱私 | 在職專案只寫問題類型與做法、封面用示意圖（FR-7）；不新增分析事件；瀏覽器端不查詢內容 | ✅ |
| VIII. 簡單優先 | 不新增套件；分享圖用靜態檔（憲章 3.1.1）；不輸出作品結構化資料（spec 沒要求） | ✅ |
| 技術基準 | 全部沿用 | ✅ |

**Post-design 重新檢查**：data-model 與 contracts 沒有引入後端、Cookie、瀏覽器端查詢或新的分析事件；E2E 用的圖片與測試頁只在 `E2E_FIXTURES=1` 時加入。結果同上：通過。

## Project Structure

### Documentation (this feature)

```text
specs/005-projects/
├── spec.md
├── plan.md              # 本檔
├── research.md          # R1～R10
├── data-model.md        # Project、ProjectSummary、Category、純函式、文案
├── quickstart.md        # 驗證指南
├── contracts/
│   └── ui-contract.md   # 路由、列表、卡片、詳細頁、SEO、錯誤訊息、測試資料
└── tasks.md             # /speckit-tasks 產生
```

### Source Code (repository root)

```text
app/
├── pages/projects/
│   ├── index.vue                   # 改寫：H1、ProjectIndex
│   └── [slug].vue                  # 改寫：封面、資訊列、內文、連結、上一個／下一個、SEO
├── components/
│   ├── ProjectIndex.vue            # 新：列表 + 空狀態（列表頁與 /__e2e/projects/empty 共用）
│   ├── ProjectDetail.vue           # 新：詳細頁畫面（頁面用 hydrate-never 渲染）
│   ├── ProjectCard.vue             # 改：linkedTags prop，技術標籤變連結
│   └── FeaturedProjects.vue        # 改：傳 linkedTags（關於我頁）
├── composables/useProjectIndex.ts  # 新：目前語系全部作品摘要
├── utils/
│   ├── project.ts                  # 加 neighbors
│   └── blog.ts                     # 加 tagsWithPosts
└── e2e/ProjectsVariant.vue         # 新：E2E 測試頁（0 個作品）
schemas/content.ts                  # 加 PROJECT_SECTIONS；projectSchema 加 ogImage（建置時算出）
modules/content-validate.ts         # checkProjects 加 4 個 H2 檢查；E2E 時也找 tests/fixtures/public
modules/e2e-fixtures.ts             # 加 projects 變體、tests/fixtures/public 加進 publicAssets
nuxt.config.ts                      # afterParse hook 加作品的 ogImage
locales/{zh-TW,en}.json             # projects.*
tests/
├── unit/project.test.ts            # 加新純函式
├── unit/blog.test.ts               # 加 tagsWithPosts
├── unit/contentValidate.test.ts    # 加段落檢查
├── e2e/005-projects.spec.ts        # 新：005-AC1～AC14（AC7、AC8、AC10 已刪除）
├── fixtures/content/{zh,en}/projects/*.md  # 4 個 H2、類別、tech
└── fixtures/public/images/fixtures/project-a.{avif,webp,jpg}
lighthouserc.json                   # 加 /projects/fixture-a、/en/projects
```

**Structure Decision**：沿用單一 Nuxt 專案結構。列表主體抽成 `ProjectIndex` 是因為 E2E 需要用空資料渲染同一個元件（R8）；其餘直接寫在頁面裡，避免像 004 一開始那樣拆出只用一次的元件。

## 實作順序（給 /speckit-tasks 參考）

1. **基礎**：純函式與單元測試；`PROJECT_SECTIONS` 與 content-validate 段落檢查（AC12）；測試資料改寫（4 個 H2、類別、tech、fixture 圖片）；文案。
2. **列表（US1）**：`useProjectIndex`、`ProjectIndex`（列表、空狀態）、`ProjectCard` 類別與技術標籤連結（AC1、AC4、AC9、AC14）。
3. **詳細頁（US2）**：版面、連結、上一個／下一個（AC2、AC3、AC5、AC6、AC11）。
4. **SEO**：afterParse hook 的 `ogImage`、`useSeoMeta`（AC13）。
5. **收尾**：a11y 頁面清單、LHCI、quickstart 手動檢查、tech-spec 目錄樹。

## Complexity Tracking

沒有違反憲章的項目。
