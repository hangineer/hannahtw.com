# 001 全站框架：導覽列、頁尾聯絡區、深淺色、404

- 版本：MVP
- 對應 PRD：F06、全站共通功能

## 目標
每一頁共用的外框：讓訪客隨時能換頁、切換語系與主題，並在頁尾找到聯絡方式。網站**不做聯絡頁與表單**，聯絡資訊放在頁尾。

## 使用者故事
- 身為任何訪客，我想在每一頁都能用導覽列換到其他主要頁面。
- 身為招募方，我想從導覽列一步進到經歷頁。
- 身為想合作的人，我想在任一頁的頁尾找到 Email 與社群連結。
- 身為夜間閱讀者，我想切換深淺色，並在下次造訪時維持我的選擇。

## 功能需求

### 導覽列
- FR-1：左側為 Logo（文字「Hannah Wang」），連到首頁。
- FR-2：主要連結依序為「關於我、文章、作品、經歷」；**不放「聯絡」**。
- FR-3：右側有語系切換（中／EN）與深淺色切換。
- FR-4：目前所在頁面在導覽列上有視覺與 `aria-current="page"` 標示。
- FR-5：手機版（< 768 px）收合成選單按鈕，開啟後以 Reka UI Dialog 呈現；按 Esc 或點遮罩可關閉，焦點回到選單按鈕。

### 頁尾聯絡區（F06）
- FR-6：每一頁頁尾有聯絡區，錨點 `#contact`。
- FR-7：聯絡區包含一句邀請文字、Email（`mailto:hanforwork896@gmail.com`）、LinkedIn、GitHub。
- FR-8：頁尾另有版權宣告、隱私權聲明連結、「Cookie 設定」按鈕、最後更新日期。
- FR-9：手機版頁尾分兩行：第一行 Email，第二行其他連結。
- FR-10：點擊 Email 連結時送出 `email_click` 事件，`source: "footer"`（受 008 規範的同意狀態控制）。

### 深淺色主題
- FR-11：預設深色；切換後存在 `localStorage`，下次造訪沿用。
- FR-12：主題在 HTML 輸出前就決定（inline script 設定 `data-theme`），載入時不閃爍。
- FR-13：切換按鈕用 Reka UI Toggle，有可讀的 `aria-label`。

### 404
- FR-14：不存在的網址回傳 404 狀態碼與自訂 404 頁，提供回首頁與熱門頁面連結。

## 驗收標準
- **SHELL-AC1**（導覽）Given 我在任一頁，When 看導覽列，Then 只出現「關於我、文章、作品、經歷」四個連結，且目前頁面有標示。
- **SHELL-AC2**（手機選單）Given 375 px 寬，When 點選單按鈕，Then 選單打開；When 按 Esc，Then 選單關閉且焦點回到選單按鈕。
- **F06-AC1** Given 任一頁，When 捲到頁尾，Then 看到聯絡區，包含 Email、LinkedIn、GitHub。
- **F06-AC2** Given 頁尾 Email 連結，Then `href` 為 `mailto:hanforwork896@gmail.com`。
- **F06-AC3** Given LinkedIn、GitHub 連結，Then 以新分頁開啟並有 `rel="noopener"`。
- **THEME-AC1** Given 我切換到淺色，When 重新整理，Then 仍是淺色，且載入過程沒有先閃出深色。
- **404-AC1** Given 一個不存在的網址，When 開啟，Then 回應 404 並顯示自訂 404 頁。

## 不在範圍
- 聯絡頁、聯絡表單。
- 導覽列上的「生活」連結（V1.1 再加）。

## 資料
- 社群連結與 Email：`data/profile.yml`
- 頁尾文字：`locales/*.json`
