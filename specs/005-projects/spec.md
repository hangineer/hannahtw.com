# 005 作品集 `/projects`、`/projects/[slug]`

- 版本：MVP
- 對應 PRD：F04、F05

## 目標
用 4–6 個代表作品展現 Hannah 做過什麼、在其中扮演的角色，以及怎麼解決問題。

## 使用者故事
- 身為招募方，我想快速看到作品的技術與成果。
- 身為技術同好，我想讀到作品背後的技術挑戰與解法。

## 功能需求

### 列表頁（F04）
- FR-1：卡片呈現封面、名稱、一句說明、技術標籤。
- FR-2：類別篩選：全部、工作、開源、社群、設計（Reka UI ToggleGroup）。
- FR-3：篩選狀態同步到網址查詢參數（`?category=community`），重新整理後保留。
- FR-4：版面桌機 3 欄、平板 2 欄、手機 1 欄。

### 詳細頁（F05）
- FR-5：固定段落順序：封面 → 專案資訊列（期間、角色、技術）→ 背景 → 我的角色 → 技術挑戰與解法 → 成果 → 連結（Demo、GitHub）→ 上一個／下一個專案。
- FR-6：外部連結在新分頁開啟並加 `rel="noopener"`。
- FR-7：在職專案只寫角色與成果，不放內部畫面與內部名稱（見憲章 VII）。

### 內容格式
- FR-8：作品放在 `content/*/projects/*.md`，front matter 至少包含：`title`、`summary`、`cover`、`category`、`tech`、`period`、`role`、`featured`、`links`。

## 驗收標準
- **F04-AC1** When 選「社群」類別，Then 只顯示社群類作品，網址帶 `?category=community`；重新整理後保留。
- **F05-AC1** Then 每個詳細頁都有背景、角色、挑戰與解法、成果四個段落。
- **F05-AC2** Then 外部連結以新分頁開啟並有 `rel="noopener"`。
- **PROJ-AC1** Then 封面圖有替代文字並延遲載入。
