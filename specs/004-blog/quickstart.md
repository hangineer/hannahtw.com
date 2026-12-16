# 004 技術文章：Quickstart（驗證指南）

用來確認 004 做完、而且行為符合 spec。
- 實作細節見 `tasks.md`。
- 介面見 [contracts/ui-contract.md](contracts/ui-contract.md)。
- 資料格式見 [data-model.md](data-model.md)。
- 設計決定見 [research.md](research.md)。

## 前置條件

- 001、002、003 已完成（PostListItem、`#tags`、`#profile`、content-validate、E2E fixtures）。
- Node 24、pnpm 12。
- 新套件：`@nuxtjs/sitemap`（research R7）。分享圖是靜態檔 `public/og-default.png`。
- **內容**：正式資料目前沒有文章，`/blog` 會顯示「還沒有文章」。這是預期行為（FR-1）。自動測試用 `tests/fixtures/content/` 的測試文章。

```bash
pnpm install
```

## 1. 建置時檢查（格式錯誤要讓建置失敗）

在 `content/zh/blog/` 放一篇合法的暫時文章（測完刪除），跑 `pnpm generate`，預期建置成功。

接著分別改壞，每改一項跑一次 `pnpm generate`，確認**建置失敗**、訊息包含檔案路徑與欄位，測完還原：

| 改法 | 預期錯誤 |
|---|---|
| `tags: [vuejs]`（004-AC9） | `content/zh/blog/<檔名>.md tags[0]：vuejs 不在 data/tags.yml` |
| 刪掉 `title` | `… title：必填` |
| `external: http://example.com` | `… external：必須以 https:// 開頭` |
| 檔名改成 `My Post.md` | `…：檔名只能用英文小寫、數字與 -` |
| 內文加 `# 標題` | `…：內文不可以有 H1` |

## 2. 建置輸出檢查

```bash
E2E_FIXTURES=1 pnpm generate
```

| 檢查 | 預期 |
|---|---|
| `.output/public/blog/page/2/index.html` | 存在（004-AC1） |
| `.output/public/blog/page/1/` | 不存在 |
| 外部文章、草稿的 `blog/<slug>/` | 不存在（004-AC4、AC5） |
| `.output/public/sitemap_index.xml`、`.output/public/__sitemap__/*.xml` | 索引列出兩個語系檔；語系檔有站內文章，沒有外部文章、草稿、`/__e2e/` |
| 文章頁 HTML | 有 `og:image`（PNG 檔存在）、`application/ld+json` 的 `BlogPosting` |
| 分享圖 | 文章頁的 `og:image` 是 cover 或 `/og-default.png`，檔案存在 |

## 3. 自動測試

```bash
pnpm lint && pnpm typecheck
pnpm test:unit   # readingMinutes、paginate、filterByTag、pickRelated、shareLinks、validateContent（004-AC9）
pnpm test:e2e    # 004-AC1～AC8、FR-3 空狀態、FR-7 複製程式碼、axe；001、002、003、009 也要通過
pnpm lhci        # /blog、/blog/page/2、/en/blog、一篇文章頁：四項 ≥ 95，JS ≤ 153,600 bytes
```

| 驗收 | 頁面 | 重點 |
|---|---|---|
| 004-AC1 | `/blog`、`/blog/page/2` | 10 篇 + 分頁；第 2 頁 2 篇；獨立 HTML |
| 004-AC2 | `/blog` 點「Vue」 | 12 篇同一頁、沒有分頁、`?tag=vue`；重新整理後仍是篩選狀態 |
| 004-AC3 | 文章頁 | 點目錄捲到標題，網址帶錨點 |
| 004-AC4 | `/blog`、`/` | 外部文章標示「外部」、新分頁；沒有站內頁；不在 sitemap |
| 004-AC5 | 建置輸出 | 草稿沒有頁面，不在列表與 sitemap |
| 004-AC6 | 文章頁（桌機） | 分享 → 複製連結：剪貼簿是 canonical 網址，出現「已複製連結」 |
| 004-AC7 | 文章頁 | LinkedIn、X 新分頁，網址參數帶 canonical 網址 |
| 004-AC8 | 中文、英文測試文章 | 3 分鐘、1 分鐘 |

## 4. 手動檢查

| 項目 | 怎麼做 | 預期 |
|---|---|---|
| 草稿預覽 | `pnpm dev`，`content/zh/blog/` 放一篇 `draft: true` | `/blog` 列出並標示「草稿」，文章頁可開；`pnpm generate` 後沒有 |
| 直接開篩選連結 | 開 `/blog?tag=vue`（重新整理） | 不會先閃出未篩選的 10 篇 |
| 手機分享 | 手機瀏覽器點「分享」 | 直接開系統分享面板；取消不出錯 |
| 程式碼顏色 | 深淺兩色看程式碼區塊 | 顏色隨主題切換，文字清楚 |
| 鍵盤 | Tab 走過標籤列、列表、分頁、分享選單、目錄、複製按鈕 | 每個都有可見焦點；分享選單可用方向鍵與 Esc |
| 截圖 | 375、768、1280，深淺兩色 | 桌機目錄在側欄，手機收合在文章開頭 |
| 分享圖 | 用 LinkedIn Post Inspector 或 X 預覽貼文章網址 | 顯示 cover 或預設圖 |

## 檢查紀錄

（實作完成後填寫）
