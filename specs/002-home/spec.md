# 002 首頁 `/`

- 版本：MVP
- 對應 PRD：F01、F09（提供的服務）、F13（狀態泡泡）

## 目標
訪客一打開網站，就知道 Hannah 是誰、最近在做什麼、寫了什麼、可以找她聊什麼。

## Clarifications

### Session 2026-12-11
- Q: 文章不到 3 篇（或 0 篇）時，「最新文章」區塊怎麼顯示？ → A: 有幾篇顯示幾篇（最多 3 篇）；目前語系 0 篇時隱藏整個區塊，包括標題與「看全部文章」。
- Q: `data/now.yml` 同一類有多筆或某類沒資料時，狀態泡泡顯示哪幾筆？ → A: 每類取 `updatedAt` 最新的一筆，依「在讀 → 最近去了 → 在學」輪播；沒資料的類別跳過；只有 1 筆時不輪播；0 筆時隱藏泡泡、保留漸層框。
- Q: 002-AC1 的「第一個畫面」用多大的手機視窗驗收？ → A: 375 × 667 px（iPhone SE）。
- Q: 「職涯諮詢」卡片連到哪個申請表單？ → A: Google 表單 `https://docs.google.com/forms/d/e/1FAIpQLSfW4O1K8rIxh24MvNBNxT382dmlvsJiKY7Hl5BUjE3OYVwvQQ/viewform`。
- Q: `data/*.yml` 的文字內容，英文版從哪裡來？ → A: 同一個 yml 內每個文字欄位分 `zh`／`en`；服務卡片加固定 `id`，事件 `topic` 用 `id`；mailto 主旨用目前語系的卡片名稱。

## 使用者故事
- 身為讀者，我想一打開網站就看到最新文章，以便決定要不要讀下去。
- 身為社群朋友，我想看到 Hannah 最近在做什麼，以便找到聊天話題。
- 身為想合作的人，我想知道可以找 Hannah 做哪些事，並直接寫信給她。

## 頁面結構（由上而下）
1. 導覽列（見 001）
2. 自我介紹
3. 最新文章
4. 提供的服務
5. 旅行足跡預覽
6. 頁尾（見 001）

## 功能需求

### 自我介紹（F01）
- FR-1：大頭照 + 一句第一人稱的介紹（H1）+ 一段補充說明。
- FR-2：下方兩個文字連結：「經歷 →」連到 `/resume`；「聯絡 →」平滑捲動到頁尾 `#contact`。
- FR-3：不放數字亮點、不放醒目的推銷按鈕。

### 狀態泡泡（F13）
- FR-4：大頭照外圈有水藍到暖橘的漸層框（類似 IG 限動框）。
- FR-5：大頭照上方有一顆對話泡泡（類似 IG 便利貼），顯示 `data/now.yml` 的項目，例如「📖 在讀《書名》」。
- FR-6：每個類別（reading、travel、learning）只取 `updatedAt` 最新的一筆，依「在讀 → 最近去了 → 在學」的順序每 4 秒輪播一次；滑鼠移入或取得焦點時暫停。
- FR-6a：沒有資料的類別跳過；只有 1 筆可顯示時固定顯示、不輪播；0 筆時不顯示泡泡，大頭照漸層框照常顯示。
- FR-7：系統開啟「減少動態效果」時停在第一筆，不自動輪播。
- FR-8：輪播區域使用 `aria-live="polite"`，螢幕閱讀器使用者可以聽到變化，但不會被打斷。

### 最新文章
- FR-9：顯示目前語系最新的文章，最多 3 篇：標題、日期、標籤；右上角「看全部文章 →」連到 `/blog`。不足 3 篇時有幾篇顯示幾篇；0 篇時整個區塊（含標題與「看全部文章」）不輸出。

### 提供的服務（F09）
- FR-10：6 張服務卡片（ServiceCard 元件），每張有圖示、名稱、一句說明：

| 名稱 | 說明 | 點擊行為 |
|---|---|---|
| 專題陪跑 | 陪你把個人專題從規劃做到上線 | mailto，主旨「專題陪跑」 |
| 職涯諮詢 | 若有興趣可以填寫表單 | 外部申請表單（新分頁）：Google 表單，網址見 `data/services.yml` |
| 講者與主持 | 技術分享、研討會議程主持，中英文皆可 | mailto，主旨「講者與主持」 |
| 網站接案 | 個人網站、活動網站與前端開發 | mailto，主旨「網站接案」 |
| 讀書會與共學 | 技術書讀書會、共學社群 | mailto，主旨「讀書會與共學」 |
| 各種有趣的合作 | 有想法就來聊聊 | mailto，主旨「各種有趣的合作」 |

- FR-11：桌機一列 3 張（共兩列），平板 2 欄，手機單欄。
- FR-12：區塊標題列右側「聊聊合作 →」捲動到頁尾 `#contact`。
- FR-13：點擊卡片時送出 `email_click` 事件（`source: "service_card"`, `topic: 卡片 id`，例如 `project-mentoring`，中英文版相同）；職涯諮詢送出 `career_form_click`。
- FR-14：卡片資料放在 `data/services.yml`，首頁與關於我頁共用。每張卡片有固定的 `id`；名稱與說明分 `zh`／`en`，依目前語系顯示，mailto 主旨也用目前語系的名稱（例如英文版為英文名稱）。

### 旅行足跡預覽
- FR-15：世界地圖縮圖（靜態 SVG 或圖片），標題列右側「去過 N 個國家／地區」；N 由 `data/travel.yml` 計算，規則同 009 FR-1（台灣不計入）。N = 0（`travel.yml` 沒有台灣以外的地點）時，整個區塊（含標題與國家數）不輸出。
- FR-16：「去過 N 個國家／地區 →」連到旅行足跡頁 `/travel`（見 010），文字後面加「→」。（2026-12-15 變更：原本 V1.1 前是純文字，旅行足跡改成 MVP 的獨立頁後改成連結）

## 驗收標準
- **002-AC1** Given 375 × 667 px 的手機視窗，When 開啟首頁，Then 大頭照、自我介紹與「經歷」「聯絡」連結都在第一個畫面內，不用捲動。
- **002-AC2** When 點「經歷」，Then 導向 `/resume`；When 點「聯絡」，Then 捲動到頁尾聯絡區。
- **002-AC3** Given `data/now.yml` 三個類別各有一筆，When 開啟首頁，Then 狀態泡泡先顯示「在讀」，並每 4 秒依「最近去了 → 在學」換下一筆。
- **002-AC4** Given 系統開啟「減少動態效果」，Then 泡泡停在第一筆不輪播。
- **002-AC5** When 修改 `data/now.yml` 並重新部署，Then 泡泡內容更新，不需要改元件。
- **002-AC6** Given 首頁「提供的服務」，Then 顯示 6 張卡片，順序與上表相同。
- **002-AC7** Given 中文版，When 點「講者與主持」，Then 開啟 `mailto:hanforwork896@gmail.com?subject=講者與主持`（主旨經 URL 編碼）。
- **002-AC8** When 點「職涯諮詢」，Then 在新分頁開啟 `https://docs.google.com/forms/d/e/1FAIpQLSfW4O1K8rIxh24MvNBNxT382dmlvsJiKY7Hl5BUjE3OYVwvQQ/viewform`，連結有 `rel="noopener"`。
- **002-AC9** Given 目前語系有 3 篇以上文章，Then 最新文章區塊顯示 3 篇，依日期由新到舊。
- **002-AC10** Given 目前語系只有 2 篇文章，Then 最新文章區塊顯示這 2 篇；Given 0 篇，Then 首頁沒有最新文章區塊。
- **002-AC11** Given 「在讀」有兩筆，Then 泡泡只顯示 `updatedAt` 較新的那筆。
- **002-AC12** Given `data/now.yml` 只有一筆，Then 泡泡固定顯示該筆不輪播；Given 0 筆，Then 不顯示泡泡，漸層框仍在。
- **002-AC13** Given 英文版 `/en`，When 點「講者與主持」卡片，Then mailto 主旨是 `data/services.yml` 裡該卡片的英文名稱，送出的事件 `topic` 與中文版相同。

## 不在範圍
- 精選作品區塊（放在關於我頁與作品集）。
- 數字亮點、證照徽章牆。


## 資料
文字欄位一律寫成 `{ zh: ..., en: ... }`，依目前語系顯示。

- `data/profile.yml`：姓名、一句介紹（zh／en）、大頭照
- `data/now.yml`：最近在做的事（`type`: reading／travel／learning、`text`（zh／en）、`updatedAt`）
- `data/services.yml`：服務卡片（`id`、`title`（zh／en）、`description`（zh／en）、`icon`、`action`: mailto｜url、`url`）
- `data/travel.yml`：旅行足跡
- `content/*/blog/`：文章
