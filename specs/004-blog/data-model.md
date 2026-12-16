# 004 技術文章：Data Model

文章是 Markdown（`content/{zh,en}/blog/*.md`），標籤是 `data/tags.yml`（002 已建立）。所有檢查在建置一開始由 content-validate 模組執行，錯誤時建置失敗（research R9）。

## BlogPost（`content/{zh,en}/blog/<slug>.md`）

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `title` | string | ✔ | 去掉前後空白後不可空白 |
| `description` | string | ✔ | 同上；列表摘要與 `<meta name="description">` |
| `date` | date | ✔ | `2026-12-15` 格式，YAML 讀成日期；發布日期 |
| `tags` | string[] | ✔ | 每個都是 `data/tags.yml` 的 `id`；可以是空陣列 |
| `draft` | boolean | | 預設 `false` |
| `external` | string | | 外部文章原文網址，必須以 `https://` 開頭 |
| `cover` | string | | 分享圖：`/` 開頭的 `.png`／`.jpg` 路徑，檔案必須在 `public/`（FR-9）；沒填時用 `/og-default.png` |
| `readingTime` | number | 自動 | 建置時由 `content:file:afterParse` 計算（R4），不寫在 front matter |
| `sitemap` | object | 自動 | `@nuxtjs/sitemap` 的欄位，過濾外部文章與草稿（R7） |

- **檔名**：`<slug>.md`，只能是英文小寫、數字與 `-`；網址 `/blog/<slug>`，英文版 `/en/blog/<slug>`。中英文以相同檔名配對（007 FR-4a）。
- **內文**：站內文章不可空白、不可有 H1；外部文章的內文不使用，可以留空。
- **錯誤訊息**：`<檔案路徑> <欄位>：<原因>`，例如 `content/zh/blog/x.md tags[0]：vuejs 不在 data/tags.yml`（004-AC9）。
- **schema 位置**：`schemas/content.ts` 的 `blogSchema(lang)`，`content.config.ts` 與 content-validate 共用。

### 狀態

| 狀態 | 條件 | 站內文章頁 | 列表、篩選、相關、最新文章 | sitemap |
|---|---|---|---|---|
| 已發布 | `draft` 不是 `true`、沒有 `external` | 有 | 有 | 有 |
| 外部 | 有 `external` | 無（404） | 有，標示「外部」、新分頁開原文 | 無 |
| 草稿 | `draft: true` | 只在 `pnpm dev` | 只在 `pnpm dev` 的 `/blog` 列表，標示「草稿」；首頁、關於我一律不顯示 | 無 |

## BlogPostSummary（列表用的摘要）

`useBlogIndex()` 回傳的資料（research R2），擴充 002 的 `PostListItem` 型別：

| 欄位 | 來源 |
|---|---|
| `path` | Nuxt Content 產生，例如 `/blog/nuxt-i18n` |
| `title`、`description`、`date`、`tags`、`external` | front matter |
| `draft` | front matter；只有 `pnpm dev` 會出現 `true` |

排序：`date` 新到舊；同一天依 `path` 排序，結果才固定。

## 規格常數

| 常數 | 值 | 依據 |
|---|---|---|
| `PER_PAGE` | 10 | FR-1 |
| `RELATED_COUNT` | 3 | FR-8 |
| 中文閱讀速度 | 每分鐘 400 字（漢字 + 英數單字） | FR-5、R4 |
| 英文閱讀速度 | 每分鐘 200 個單字 | FR-5 |
| 目錄層級 | H2、H3 | FR-6 |

## 純函式（`app/utils/blog.ts`，Vitest 測試）

| 函式 | 說明 |
|---|---|
| `readingMinutes(markdown, lang)` | 閱讀分鐘數：去掉 front matter、HTML 註解、程式碼區塊、Markdown 符號與網址後計算；無條件進位，最少 1（R4、004-AC8） |
| `paginate(posts, page)` | 回傳 `{ items, totalPages }`；`page` 超出範圍時 `items` 為空 |
| `filterByTag(posts, tag)` | 回傳含該標籤的全部文章；`tag` 不存在時回傳空陣列 |
| `pickRelated(current, posts)` | 依共同標籤數多到少、日期新到舊、`path` 排序，排除自己，取前 3 篇（R8） |
| `shareLinks(url, title)` | 回傳 LinkedIn、X 的分享網址（R6） |

## Tag（`data/tags.yml`，沿用 002）

| 欄位 | 型別 | 規則 |
|---|---|---|
| `id` | string | 英文小寫，不重複；用在網址 `?tag=` 與 front matter |
| `name` | `{ zh, en }` | 標籤列與列表顯示目前語系的名稱 |

標籤列依檔案順序顯示全部標籤，包含目前沒有文章的（Clarification 2026-12-16）。

## 介面文案（locales）

新增 `blog.*`（中／英）：

| 鍵 | 中文 | 英文 |
|---|---|---|
| `blog.title` | 文章 | Posts |
| `blog.listTitle` | 文章列表 | Post list |
| `blog.tagsLabel` | 標籤 | Tags |
| `blog.allTags` | 全部 | All |
| `blog.noMatch` | 沒有符合的文章 | No matching posts |
| `blog.empty` | 還沒有文章 | No posts yet |
| `blog.pagination` | 分頁 | Pagination |
| `blog.prev`、`blog.next` | 上一頁、下一頁 | Previous、Next |
| `blog.pageOf` | 第 {page} 頁，共 {total} 頁 | Page {page} of {total} |
| `blog.readingTime` | {n} 分鐘閱讀 | {n} min read |
| `blog.toc` | 目錄 | On this page |
| `blog.related` | 相關文章 | Related posts |
| `blog.draft` | 草稿 | Draft |
| `blog.share` | 分享 | Share |
| `blog.copyLink` | 複製連結 | Copy link |
| `blog.copied` | 已複製連結 | Link copied |
| `blog.copyCode` | 複製 | Copy |
| `blog.codeCopied` | 已複製 | Copied |
| `blog.author` | 作者 | Author |

`post.external`（外部）、`common.newTab` 沿用 002。
