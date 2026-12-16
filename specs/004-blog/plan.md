# Implementation Plan: 004 技術文章

**Branch**: `004-blog` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-blog/spec.md`

## Summary

做文章列表頁 `/blog`（分頁、標籤篩選）與文章頁 `/blog/[slug]`（閱讀時間、目錄、語法高亮、複製、分享、作者卡、相關文章、OG 圖、結構化資料），取代 001 的暫時頁。

技術做法：
- **一份摘要資料**：`useBlogIndex()` 在建置時取得目前語系全部文章的摘要，寫進 payload。分頁、標籤篩選、相關文章都用純函式處理這份資料，瀏覽器端不呼叫 `queryCollection`（R2）。
- **路由靠預先產生爬取**：`/blog/page/[page]`、`/blog/[slug]` 由列表的連結爬到；外部文章與草稿沒有連結，自然不產生頁面（R1）。
- **篩選在瀏覽器端**，用 `<head>` 的同步 script 先隱藏列表，避免直接開篩選連結時閃一下（R3）。
- **閱讀時間在建置時計算**：`content:file:afterParse` hook 寫入 `readingTime`（R4）。
- **文章內文不 hydrate**：`hydrate-never` + 事件委派處理複製按鈕；分享選單延遲 hydration（R5、R6）。
- **新套件**：`nuxt-og-image`（建置時產生 OG 圖，憲章已列）、`@nuxtjs/sitemap`（R7）。
- **建置時檢查**：content-validate 加入文章（標籤、欄位、檔名、H1），錯誤時建置失敗（R9）。

## Technical Context

**Language/Version**: TypeScript 5（strict），Node 24，pnpm 12（同 001～003）

**Primary Dependencies**: 沿用 Nuxt 4.7、@nuxt/content 3.17（Shiki 高亮、`body.toc`）、@nuxtjs/i18n 10.8、reka-ui 2.12（DropdownMenu）、Tailwind CSS 4.3、zod 3.25、yaml 2.9。**新增**：`nuxt-og-image`（`zeroRuntime`，Satori）、`@nuxtjs/sitemap`（`defineSitemapSchema` 過濾外部文章與草稿）。

**Storage**: 無後端。建置時讀 `content/{zh,en}/blog/*.md`、`data/tags.yml`、`data/profile.yml`；E2E 讀 `tests/fixtures/content/`

**Testing**: Vitest 測 `readingMinutes`、`paginate`、`filterByTag`、`pickRelated`、`shareLinks` 與 `validateContent` 的文章檢查（004-AC9）。Playwright 測 004-AC1～AC8、FR-3 空狀態、FR-7 複製程式碼，用 `E2E_FIXTURES=1` 的 12 篇測試文章。另外跑 axe（深淺兩色）和 Lighthouse CI。

**Target Platform**: 靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**Project Type**: 靜態網站（單一 Nuxt 專案，無後端）

**Performance Goals**: Lighthouse 手機四項 ≥ 95；LCP ≤ 2.5 s；CLS ≤ 0.1；每頁 JS ≤ 153,600 bytes（LHCI 斷言）

**Constraints**:
- 分頁、文章頁都是獨立的靜態 HTML（004-AC1）。
- 同意前不能寫入 Cookie，localStorage 只能有 `hannahtw:theme`（008 FR-7a）：瀏覽器端不能呼叫 `queryCollection`。
- 只用 tokens；文案放在 `locales/`。互動元件以 Reka UI 為基礎。

**Scale/Scope**：3 個頁面元件（中英兩版）；新增元件約 6 個（BlogTagBar、BlogPagination、PostToc、AuthorCard、ShareMenu、ProsePre）與 OG 版型；1 個 composable；5 個純函式；擴充 1 個模組（content-validate）；驗收標準 9 條

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 檢查 | 結果 |
|---|---|---|
| I. 規格優先 | spec 已 clarify（Session 2026-12-11、2026-12-16）；「還沒有文章」的狀態已先補進 FR-1。沒有待確認事項 | ✅ |
| II. 無障礙 | 標題層級不跳號（R10）；標籤列、分頁、目錄都是 `<nav>`／`<aside>` 加標籤；分享用 Reka UI DropdownMenu；複製結果用 `aria-live`；外部連結有新分頁提示；axe 掃描深淺兩色 | ✅ |
| III. 效能 | 內文 `hydrate-never`、分享選單延遲 hydration、複製用事件委派；OG 圖在建置時產生；LHCI 實測（R13） | ✅（需實測） |
| IV. 設計系統 | 新元件只用 tokens；Shiki 語法顏色依憲章 3.1.0 的例外，程式碼區塊的底色、外框、字型仍用 tokens，對比由 axe 驗證（R5） | ✅ |
| V. 測試 | 004-AC1～AC9 都有測試（AC9 用 Vitest + quickstart，同 003、009）；純函式用 Vitest | ✅ |
| VI. 內容與程式分離 | 新增文章只加 Markdown；標籤在 `data/tags.yml`；文案在 `locales/`；格式錯誤時建置失敗 | ✅ |
| VII. 隱私 | 不新增分析事件；瀏覽器端不查詢內容，不會把內容寫進 localStorage（R2）；分享連結不帶追蹤參數 | ✅ |
| VIII. 簡單優先 | 新增 2 個套件（nuxt-og-image 已在技術基準；sitemap 是 spec 要求），不自己寫 sitemap 或 OG 產生器；JSON-LD 不另裝套件 | ✅ |
| 技術基準 | nuxt-og-image 在憲章第 3 節；`@nuxtjs/sitemap` 是新增項目，不取代任何既有選擇，實作時補進 tech-spec 第 4 節 | ✅ |

**Post-design 重新檢查**：data-model 與 contracts 沒有引入後端、Cookie、瀏覽器端查詢或新的分析事件。OG 圖在建置時產生，部署後沒有伺服器端程式。結果同上：通過。

## Project Structure

### Documentation (this feature)

```text
specs/004-blog/
├── spec.md
├── plan.md              # 本文件
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1：路由、列表、文章頁、分享、head、共用函式、測試資料
└── tasks.md             # Phase 2（/speckit-tasks 產生）
```

### Source Code (repository root)

```text
app/
├── pages/blog/
│   ├── index.vue                   # 改：第 1 頁 + 標籤篩選（取代暫時頁）
│   ├── page/[page].vue             # 新：第 2 頁起
│   └── [slug].vue                  # 改：文章頁（取代暫時頁）
├── components/
│   ├── PostListItem.vue            # 改：description、headingLevel、草稿標示
│   ├── BlogTagBar.vue              # 新：標籤列
│   ├── BlogPagination.vue          # 新：分頁
│   ├── PostToc.vue                 # 新：目錄（桌機側欄、手機 details）
│   ├── AuthorCard.vue              # 新：作者卡
│   ├── ShareMenu.vue               # 新：分享（Reka UI DropdownMenu）
│   ├── content/ProsePre.vue        # 新：程式碼區塊 + 複製按鈕
│   └── OgImage/Default.takumi.vue  # 新：OG 圖共用版型
├── composables/useBlogIndex.ts     # 新：目前語系全部文章摘要
└── utils/blog.ts                   # 新：readingMinutes、paginate、filterByTag、pickRelated、shareLinks
modules/content-validate.ts         # 改：加 checkBlog
schemas/content.ts                  # 改：加 blogSchema
content.config.ts                   # 改：blogSchema 改用共用版、readingTime、sitemap 欄位
nuxt.config.ts                      # 改：og-image、sitemap、toc depth、highlight、afterParse hook；移除 /blog/sample
assets/css/base.css                 # 改：Shiki 淺色主題切換、data-blog-filter 隱藏規則、文章排版
locales/zh-TW.json、en.json         # 改：blog.*
lighthouserc.json                   # 改：/blog/sample 換成測試文章，加 /blog/page/2、/en/blog
tests/
├── e2e/004-blog.spec.ts            # 新
├── e2e/a11y.spec.ts 等             # 改：/blog/sample 換成測試文章
├── fixtures/content/{zh,en}/blog/  # 擴充：12 篇 + 草稿；目錄、程式碼、字數
└── unit/blog.test.ts、contentValidate.test.ts
docs/tech-spec.md                   # 改：第 2 節目錄樹、第 4 節加 sitemap
```

**Structure Decision**: 延續 001～003 的單一 Nuxt 4 專案與 `app/` 目錄：
- **Markdown 內容**：front matter 的 zod schema 放 `schemas/content.ts`，Nuxt Content 與 content-validate 共用（同 003）。
- **列表邏輯**：分頁、篩選、相關文章是純函式，放 `app/utils/blog.ts`，元件只負責顯示。
- **共用元件**：PostListItem 繼續給首頁、關於我、文章列表、相關文章共用；OG 版型之後其他頁面也可用。

## 實作順序（給 /speckit-tasks）

1. **基礎**：安裝 nuxt-og-image、@nuxtjs/sitemap；`blogSchema` 共用化、`readingTime` hook、toc depth、highlight 設定；content-validate 加文章檢查（004-AC9）；`app/utils/blog.ts` 與 Vitest；測試文章擴充為 12 篇；移除 `/blog/sample`。
2. **列表頁**：`useBlogIndex` → PostListItem 擴充 → `/blog`、`/blog/page/[page]`、分頁（004-AC1）→ 標籤列與篩選、空狀態、防閃動（004-AC2、FR-3）→ 外部文章與草稿（004-AC4、AC5）。
3. **文章頁**：標題區與閱讀時間（004-AC8）→ 內文與目錄（004-AC3）→ 程式碼高亮與複製（FR-7）→ 作者卡與相關文章（FR-8）→ 分享（004-AC6、AC7）。
4. **SEO**：title、description、OG 圖、JSON-LD、sitemap（FR-9、FR-10、004-AC4、AC5）。
5. **收尾**：axe、LHCI 實測並記錄、草稿與手機分享的手動檢查、quickstart、tech-spec。

## Complexity Tracking

| 項目 | 為什麼需要 | 更簡單的做法為什麼不行 |
|---|---|---|
| `<head>` 的同步 script 隱藏篩選前的列表（R3） | 直接開 `/blog?tag=vue` 時，預先產生的 HTML 是未篩選的第 1 頁 | 不處理：讀者會先看到 10 篇不相關的文章再跳成篩選結果 |
| 事件委派處理複製按鈕（R5） | 內文 `hydrate-never` 才能壓在 JS 上限內（003 R1 實測） | 讓內文 hydrate：會下載整套 Markdown 渲染程式 |
| 新增 `@nuxtjs/sitemap`（R7） | spec 要求外部文章、草稿不在 sitemap，需要先有 sitemap | 自己產生：要處理中英文 hreflang 與預先產生的路由 |
