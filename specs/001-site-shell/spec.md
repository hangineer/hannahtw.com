# 001 全站框架：導覽列、頁尾聯絡區、深淺色、404

- 版本：MVP
- 對應 PRD：F06、全站共通功能

## 目標
每一頁共用的外框：讓訪客隨時能換頁、切換語系與主題，並在頁尾找到聯絡方式。網站**不做聯絡頁與表單**，聯絡資訊放在頁尾。

## Clarifications

### Session 2026-12-11
- Q: 在文章、作品內頁時，導覽列要不要標示上層分類？ → A: 要，視覺標示相同；列表頁用 `aria-current="page"`，內頁（含分頁）用 `aria-current="true"`。
- Q: 頁尾「最後更新日期」顯示什麼日期？ → A: 每頁顯示自己內容的最後更新日期，取該頁對應 `content/`、`data/` 檔案最後一次 Git commit 的日期；沒有對應內容檔的頁面不顯示。

## 使用者故事
- 身為任何訪客，我想在每一頁都能用導覽列換到其他主要頁面。
- 身為招募方，我想從導覽列一步進到關於我，看到經歷。
- 身為想合作的人，我想在任一頁的頁尾找到 Email 與社群連結。
- 身為夜間閱讀者，我想切換深淺色，並在下次造訪時維持我的選擇。

## 功能需求

### 導覽列
- FR-1：左側為 Logo（文字「Hannah Wang」），連到首頁。
- FR-2：主要連結依序為「關於我、文章、作品、旅行足跡」。「旅行足跡」連到 `/travel`（見 009）。
- FR-3：右側有語系切換（中／EN）與深淺色切換。
- FR-4：目前所在區塊在導覽列上有視覺標示。位於該連結本身（例如 `/blog`、`/en/blog`）時加 `aria-current="page"`；位於其下的內頁（例如 `/blog/xxx`、`/blog/page/2`、`/projects/xxx`）時視覺標示相同，改加 `aria-current="true"`。首頁不標示任何連結。
- FR-5：手機版（< 768 px）收合成選單按鈕，開啟後以 Reka UI Dialog 呈現；按 Esc 或點遮罩可關閉，焦點回到選單按鈕。

### 頁尾聯絡區（F06）
- FR-6：每一頁頁尾有聯絡區，錨點 `#contact`。
- FR-7：聯絡區包含一句邀請文字、Email（`mailto:hanforwork896@gmail.com`）、LinkedIn、GitHub。
- FR-8：頁尾另有版權宣告、隱私權聲明連結、「Cookie 設定」按鈕、最後更新日期。
- FR-8a：「最後更新日期」是**該頁內容**的更新日期：建置時取該頁對應的 `content/`、`data/` 檔案中最後一次 Git commit 的日期（多個檔案取最新），依語系格式化（中文 `2026/12/11`、英文 `Dec 11, 2026`）。沒有對應內容檔的頁面（例如 404）不顯示這一項。CI 建置時需取得完整 Git 歷史，否則日期會錯。
- FR-9：頁尾的 Email、LinkedIn、GitHub 以 icon 並排呈現（手機與桌機相同），連結名稱寫在 `aria-label`，滑過時以 `title` 顯示。
- FR-10：點擊 Email 連結時送出 `email_click` 事件，`source: "footer"`（受 008 規範的同意狀態控制）。

### 深淺色主題
- FR-11：預設深色；切換後存在 `localStorage`，下次造訪沿用。
- FR-12：主題在 HTML 輸出前就決定（inline script 設定 `data-theme`），載入時不閃爍。
- FR-13：切換按鈕用原生 `<button>`，以 `aria-pressed` 表示是否為淺色，有可讀的 `aria-label`。（2026-12-24 由 Reka UI Toggle 改為原生按鈕：只有它讓 Reka UI 進入每頁都要下載的入口 chunk，改掉後每頁 JS 少約 6.7 KB，見 007 T033。）

### 404
- FR-14：不存在的網址回傳 404 狀態碼與自訂 404 頁，提供回首頁的連結。

## 驗收標準
- **001-AC1**（導覽）Given 我在任一頁，When 看導覽列，Then 只出現「關於我、文章、作品、旅行足跡」四個連結；Given 在 `/blog`，Then「文章」有 `aria-current="page"`；Given 在 `/blog/xxx`，Then「文章」有相同視覺標示與 `aria-current="true"`。
- **001-AC2**（手機選單）Given 375 px 寬，When 點選單按鈕，Then 選單打開；When 按 Esc，Then 選單關閉且焦點回到選單按鈕。
- **001-AC3** Given 任一頁，When 捲到頁尾，Then 看到聯絡區，包含 Email、LinkedIn、GitHub。
- **001-AC4** Given 頁尾 Email 連結，Then `href` 為 `mailto:hanforwork896@gmail.com`。
- **001-AC5** Given LinkedIn、GitHub 連結，Then 以新分頁開啟並有 `rel="noopener"`。
- **001-AC6** Given 我切換到淺色，When 重新整理，Then 仍是淺色，且載入過程沒有先閃出深色。
- **001-AC7** Given 一個不存在的網址，When 開啟，Then 回應 404 並顯示自訂 404 頁。
- **001-AC8** Given `data/travel.yml` 最後一次 commit 在 2026-12-01、`content/zh/about.md` 在 2026-12-10，Then `/travel` 頁尾顯示 `2026/12/01`、`/about` 顯示 `2026/12/10`；404 頁頁尾沒有最後更新日期。

## 不在範圍
- 聯絡頁、聯絡表單。

## 資料
- 社群連結與 Email：`data/profile.yml`
- 頁尾文字：`locales/*.json`
