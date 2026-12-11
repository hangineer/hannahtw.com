# 004 技術文章 `/blog`、`/blog/[slug]`

- 版本：MVP
- 對應 PRD：F07

## 目標
寫作是數位家園的核心：讓 Hannah 用 Markdown 輕鬆發文，讓讀者依主題找到想讀的文章。

## 使用者故事
- 身為技術同好，我想依標籤瀏覽文章，以便找到有興趣的主題。
- 身為讀者，我想在長文裡用目錄跳到想看的段落。
- 身為網站擁有者，我想只寫 Markdown 就能發布，不用改元件。

## 功能需求

### 列表頁
- FR-1：文章依發布日期由新到舊排列，每頁 10 篇，有分頁。
- FR-2：每筆顯示標題、日期、摘要、標籤。
- FR-3：頂部標籤列可篩選；篩選狀態同步到網址查詢參數（`?tag=vue`），重新整理後保留。
- FR-4：外部文章（例如 iThome 鐵人賽）在列表上標示「外部」，點擊在新分頁開啟原文。

### 文章頁
- FR-5：標題、發布日期、閱讀時間（依字數估算）。
- FR-6：桌機版側欄目錄（H2、H3），點擊跳到對應標題；手機版目錄收合在文章開頭。
- FR-7：程式碼區塊有語法高亮與複製按鈕。
- FR-8：文末作者卡（大頭照、一句介紹、連到 `/about`）與 2–3 篇相關文章（同標籤優先）。
- FR-9：每篇有自己的 title、description 與 OG 圖（nuxt-og-image 共用版型）。
- FR-10：輸出 Article 結構化資料。

### 內容格式
- FR-11：文章放在 `content/zh/blog/*.md` 與 `content/en/blog/*.md`，front matter 至少包含：`title`、`description`、`date`、`tags`、`draft`、`external`（選填，外部文章網址）。
- FR-12：`draft: true` 的文章不出現在正式環境。

## 驗收標準
- **F07-AC1** Given 有 12 篇文章，When 開啟 `/blog`，Then 第一頁顯示 10 篇，有第 2 頁。
- **F07-AC2** When 點標籤「Vue」，Then 只顯示有 Vue 標籤的文章，網址帶 `?tag=vue`；重新整理後仍是篩選狀態。
- **F07-AC3** When 在文章頁點目錄項目，Then 捲動到對應標題，網址帶上錨點。
- **F07-AC4** Given 一篇 `external` 文章，When 點擊，Then 在新分頁開啟原文。
- **F07-AC5** Given `draft: true`，Then 正式建置中不出現該文章。

## 不在範圍
- 留言（導向 GitHub Discussions 或社群平台）、RSS 與站內搜尋（V2）。
