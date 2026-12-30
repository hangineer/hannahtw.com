# 004 技術文章：UI Contract

這份合約定義文章列表頁、文章頁對**使用者、輔助科技、測試與其他功能**公開的介面。外框（header、`main#main`、footer、語系 head、canonical、hreflang）見 [001 contracts](../../001-site-shell/contracts/ui-contract.md)。改動任何一項要先改這裡與 spec。

## 1. 路由

| 路由 | 內容 | 不存在時 |
|---|---|---|
| `/blog`、`/en/blog` | 第 1 頁；`?tag=<id>` 時顯示篩選結果 | — |
| `/blog/page/<n>`、`/en/blog/page/<n>` | 第 n 頁（n ≥ 2） | n = 1、非整數、超過總頁數：404 |
| `/blog/<slug>`、`/en/blog/<slug>` | 站內文章 | 找不到、外部文章、正式建置的草稿：404 |
| `/sitemap_index.xml` | sitemap 索引，列出 `/__sitemap__/zh-TW.xml`、`/__sitemap__/en.xml`（`/sitemap.xml` 內容相同）；不含外部文章、草稿、`/__e2e/**` | — |

## 2. 列表頁（`/blog`、`/blog/page/<n>`）

```html
<h1>文章</h1>
<nav aria-label="標籤" data-testid="tag-bar">
  <a href="/blog" aria-current="true">全部</a>
  <a href="/blog?tag=vue">Vue</a> …            <!-- data/tags.yml 全部標籤，依檔案順序 -->
</nav>
<section aria-labelledby="post-list-title">
  <h2 id="post-list-title" class="sr-only">文章列表</h2>
  <ul data-testid="post-list">
    <li data-testid="post-item">…</li>
  </ul>
  <p data-testid="post-empty">沒有符合的文章</p> <!-- 篩選結果 0 篇時取代列表 -->
</section>
<nav aria-label="分頁" data-testid="pagination">
  <a rel="prev" href="/blog">上一頁</a>
  <span>第 2 頁，共 2 頁</span>
  <a rel="next" href="…">下一頁</a>
</nav>
```

| 項目 | 規格 |
|---|---|
| 排序、每頁篇數 | 日期新到舊；每頁 10 篇（FR-1） |
| 標籤列 | 「全部」+ `data/tags.yml` 全部標籤；連結一律指向第 1 頁（`/blog?tag=<id>`）；目前選中的加 `aria-current="true"`（沒有 `tag` 時是「全部」） |
| 篩選 | 只在 `/blog` 生效；結果全部列出，不顯示 `pagination`（FR-3） |
| 0 篇 | 篩選結果 0 篇（標籤沒有文章或不在 `tags.yml`）：`post-empty`「沒有符合的文章」。沒有任何已發布文章：`post-empty`「還沒有文章」。兩者都不顯示分頁 |
| 分頁 | 只有 1 頁時不輸出。第 1 頁沒有「上一頁」，最後一頁沒有「下一頁」；第 2 頁的「上一頁」連到 `/blog`（不是 `/blog/page/1`） |
| 載入篩選連結 | 網址有 `tag` 參數時，`<head>` 的同步 script 在 `<html>` 加 `data-blog-filter`，列表與分頁先隱藏；篩選完成後移除（research R3） |
| 版面（2026-12-29） | 外框卡片網格：手機 1 欄、640px 起 2 欄、1024px 起 3 欄；標籤列是文字分頁，選中的加強調色底線；卡片由上到下：封面圖（front matter 的 `cover`，沒填用 `/og-default.png`；`alt=""`）、日期 · 閱讀時間、標題（h3，連結蓋住整張卡片）、摘要（最多 3 行）、「外部」標示與標籤。外部文章、草稿的行為同 §3 |
| 卡片／列表切換（FR-2a） | 兩個 icon 按鈕，滑鼠移上或鍵盤聚焦時顯示同名提示；預設卡片。選擇存在 `useState("blogView")`，不存進瀏覽器。列表用 PostListItem（`description`） |
| 草稿（只有 `pnpm dev`） | 列出草稿，標題旁加 `data-testid="draft-badge"`「草稿」 |

## 3. 文章列表項目（PostListItem，002 擴充）

| prop | 型別 | 說明 |
|---|---|---|
| `post` | `BlogPostSummary` | 見 data-model |
| `description` | boolean，預設 `false` | 顯示摘要（列表用） |
| `headingLevel` | `2 \| 3`，預設 3 | 標題層級 |

- 外部文章：`ExternalLink` 新分頁開原文、`rel="noopener"`、sr-only「在新分頁開啟」、可見的「外部」標示（FR-4）。首頁、關於我、相關文章（PostListItem）與列表頁的卡片行為一致。
- 日期用 `<time datetime="YYYY-MM-DD">`，格式同 001 的 `formatLastUpdated`。

## 4. 文章頁（`/blog/<slug>`）

```html
<article>
  <header>
    <h1>文章標題</h1>
    <p><time datetime="2026-12-15">2026/12/15</time> · <span data-testid="reading-time">3 分鐘閱讀</span></p>
    <ul>標籤</ul>
    <ShareMenu />                               <!-- §5 -->
  </header>
  <details data-testid="toc-mobile"><summary>目錄</summary><ol>…</ol></details>  <!-- lg 以下 -->
  <div class="prose" data-testid="post-body">…</div>
  <aside aria-label="目錄" data-testid="toc">…</aside>                          <!-- lg 以上，sticky -->
  <aside aria-label="作者" data-testid="author-card">…</aside>
  <section aria-labelledby="related-title" data-testid="related">
    <h2 id="related-title">相關文章</h2>
    <ul>PostListItem × 最多 3</ul>
  </section>
</article>
```

| 項目 | 規格 |
|---|---|
| 閱讀時間 | `readingTime` 分鐘數（FR-5、004-AC8） |
| 目錄 | H2、H3；`<a href="#<heading id>">`，點擊後網址帶錨點（004-AC3）；沒有 H2、H3 時桌機與手機都不輸出 |
| 程式碼區塊 | Shiki 高亮，深淺色依 `data-theme` 切換；每個 `<pre>` 旁有 `<button data-copy-code>`「複製」，點擊後複製該區塊文字，按鈕暫時顯示「已複製」 |
| 作者卡 | 大頭照（`alt` 為姓名）、姓名、一句介紹（`#profile`）、連到 `/about` |
| 相關文章 | 規則見 data-model `pickRelated`；0 篇時整個區塊不輸出 |
| 草稿（只有 `pnpm dev`） | H1 旁加「草稿」標示 |

## 5. 分享（ShareMenu）

| 項目 | 規格 |
|---|---|
| 觸發按鈕 | `<button>`「分享」，Reka UI `DropdownMenu`；頁面上用 `<LazyShareMenu hydrate-on-interaction>` |
| 選單項目 | 「複製連結」（menuitem）、「LinkedIn」、「X」（新分頁連結，`rel="noopener"`） |
| 分享網址 | canonical 網址，例如 `https://hannahtw.com/blog/nuxt-i18n`、`https://hannahtw.com/en/blog/nuxt-i18n` |
| LinkedIn | `https://www.linkedin.com/sharing/share-offsite/?url=<encoded url>` |
| X | `https://x.com/intent/post?url=<encoded url>&text=<encoded title>` |
| 複製成功 | `role="status"`（`aria-live="polite"`）區域顯示「已複製連結」，約 2 秒後清除（004-AC6） |
| 系統分享面板 | `navigator.share` 存在且 `(pointer: coarse)` 時，點「分享」直接呼叫 `navigator.share({ title, url })`，不開選單；使用者取消不顯示錯誤 |

## 6. head

| 項目 | 規格 |
|---|---|
| title | 列表：「文章 · Hannah Wang」；文章：「<文章標題> · Hannah Wang」 |
| description | 文章的 `description` |
| OG | `og:type=article`；`og:image` 是 `cover` 的完整網址，沒有 cover 時是 `https://hannahtw.com/og-default.png`；`twitter:card=summary_large_image`（全站預設，layout 輸出） |
| JSON-LD | `<script type="application/ld+json">`：`BlogPosting`，含 `headline`、`description`、`datePublished`、`inLanguage`、`url`、`image`、`author`（`Person`）（FR-10） |

## 7. 共用函式與元件（給其他功能使用）

| 名稱 | 介面 | 使用者 |
|---|---|---|
| `useBlogIndex()` | 目前語系全部已發布文章摘要（`pnpm dev` 含草稿），新到舊 | 004；005 之後可用 |
| `PostListItem` | §3 | 002、003、004 |
| `paginate`、`filterByTag`、`pickRelated`、`readingMinutes`、`shareLinks` | data-model「純函式」 | 004 |
| `ogImageUrl(siteUrl, cover?)`、`DEFAULT_OG_IMAGE` | `app/utils/blog.ts`；分享圖完整網址 | layout、004；005 之後共用 |

## 8. 測試資料約定（`E2E_FIXTURES=1`）

| 資料 | 內容 | 用途 |
|---|---|---|
| `tests/fixtures/content/zh/blog/` | 12 篇已發布（全部有 `vue`，1 篇外部），1 篇草稿 | 004-AC1、AC2、AC4、AC5 |
| 其中一篇站內文章 | H2、H3、程式碼區塊；正文 1,000 個中文字 | 004-AC3、AC6、AC7、AC8、FR-7 |
| `tests/fixtures/content/en/blog/` | 11 篇，與中文成對（不含外部的 post-c 與草稿，007 FR-5），其中一篇正文 150 個英文單字 | 004-AC8、007-AC4 |
| `career` 標籤 | 沒有任何文章 | FR-3 的「沒有符合的文章」 |
