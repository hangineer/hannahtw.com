# 002 首頁：Data Model

所有資料在建置時讀取，沒有後端或資料庫。文字欄位一律是 `Localized = { zh: string, en: string }`（兩個都必填、不可空白），依目前語系顯示。

**驗證**：`modules/site-data.ts` 在建置時檢查以下規則，不符合就建置失敗，錯誤訊息包含檔名、項目索引與欄位（例如 `data/services.yml services[2].action：只能是 mailto 或 url`），做法同 001 的 Profile。

## Profile（`data/profile.yml`，001 已有，002 擴充）

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `intro` | Localized | ✔ | H1 一句第一人稱介紹（FR-1）。中文 ≤ 30 字、英文 ≤ 80 字元（R6 的第一個畫面高度預算） |
| `bio` | Localized | ✔ | **新增**。H1 下方的補充說明（FR-1）。中文 ≤ 60 字、英文 ≤ 200 字元 |
| `avatar` | string | ✔ | `public/` 底下的路徑，不含副檔名，例如 `/images/avatar`；頁面輸出 `.avif` 與 `.webp` 兩種來源，建置時檢查兩個檔案都存在 |

- `avatar` 從「含副檔名的單一路徑」改成「不含副檔名」，`modules/profile-schema.ts` 與 001 data-model 一起更新。
- 003 的大頭照、004 的作者卡共用同一組欄位。

## NowItem（`data/now.yml`）

檔案內容是 `NowItem[]`（可以是空清單）。

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `type` | `'reading' \| 'travel' \| 'learning'` | ✔ | 其他值建置失敗 |
| `text` | Localized | ✔ | 只寫內容本身，例如書名「原子習慣」；前綴（「在讀《…》」）由 locales 加上。中文 ≤ 20 字、英文 ≤ 48 字元（泡泡最多兩行） |
| `updatedAt` | string | ✔ | `YYYY-MM-DD`，必須是合法日期 |

### 選取規則（`pickNowItems`，FR-6、FR-6a；003 FR-2 共用）

1. 依 `type` 分組，每組取 `updatedAt` 最新的一筆；日期相同時取檔案中較前面的那筆。
2. 依 `reading → travel → learning` 排序；沒有資料的類別跳過。
3. 結果 0～3 筆：

| 筆數 | 泡泡 |
|---|---|
| 0 | 不輸出；大頭照漸層框照常 |
| 1 | 固定顯示，不輪播 |
| 2～3 | 每 4 秒輪播；hover／focus 暫停；減少動態時停在第一筆 |

### 泡泡文案（locales）

| `type` | 文案鍵 | 中文 | 英文 | 前綴（`aria-hidden`） |
|---|---|---|---|---|
| reading | `home.now.reading` | 在讀《{text}》 | Reading “{text}” | 📖 |
| travel | `home.now.travel` | 最近去了{text} | Recently in {text} | ✈️ |
| learning | `home.now.learning` | 在學 {text} | Learning {text} | 🌱 |

## Service（`data/services.yml`）

檔案內容是 `Service[]`，**剛好 6 筆**，顯示順序 = 檔案順序（002-AC6）。首頁與 003 共用。

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `id` | string | ✔ | 小寫英文與 `-`，不可重複；用在 `email_click.topic`，中英文相同 |
| `title` | Localized | ✔ | 卡片名稱；mailto 主旨用目前語系的值 |
| `description` | Localized | ✔ | 一句說明 |
| `icon` | `'mentoring' \| 'career' \| 'speaking' \| 'web' \| 'study-group' \| 'collab'` | ✔ | 對應 `public/icons/services.svg` 裡的 `<symbol id>` |
| `action` | `'mailto' \| 'url'` | ✔ | |
| `url` | string | `action: url` 時必填 | `https://` 開頭；`action: mailto` 時不可填 |

### 上線資料

| 順序 | `id` | `title.zh` | `title.en` | `icon` | `action` |
|---|---|---|---|---|---|
| 1 | `project-mentoring` | 專題陪跑 | Project Coach | mentoring | mailto |
| 2 | `career-consulting` | 職涯諮詢 | Career Consulting | career | url（Google 表單，網址見 spec Clarifications） |
| 3 | `speaking-hosting` | 講者與主持 | Speaking & Hosting | speaking | mailto |
| 4 | `web-development` | 網站接案 | Web Development | web | mailto |
| 5 | `study-group` | 讀書會與共學 | Study Groups | study-group | mailto |
| 6 | `collaboration` | 各種有趣的合作 | Fun Collaborations | collab | mailto |

英文 `title`、`description` 是草稿，上線前由 Hannah 確認。

## TravelPlace（`data/travel.yml`）

檔案內容是 `TravelPlace[]`。002 只用到 `code`；`cities`、`links` 的完整規則屬於 009，這裡先驗證型別。

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `code` | string | ✔ | ISO 3166-1 alpha-2 大寫（`i18n-iso-countries` 的 `isValid`），不可重複；`TW` 代表家 |
| `cities` | `Localized[]` | ✔ | 至少一個（009 計算城市數 M） |
| `links` | `{ label: Localized, url: string }[]` | | 選填；`url` 為 `https://`（009 FR-5） |

### 計算（`countVisited`，FR-15；003 FR-7、009 FR-1 共用）

- N = 不重複的 `code` 數量，**排除 `TW`**；`HK`、`MO` 各算一個。
- N = 0 時首頁不輸出旅行足跡區塊（research R5）。
- 文案 `home.travel.count`：「去過 {n} 個國家／地區」／「Visited {n} countries and regions」（英文 N = 1 時用單數，vue-i18n 複數形式）。不含「→」；V1.1 變成連結時由元件加上。

## Tag（`data/tags.yml`）

002 只用來顯示文章標籤名稱；完整規則與建置失敗檢查屬於 004 FR-14。

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `id` | string | ✔ | 英文小寫，不可重複 |
| `name` | Localized | ✔ | |

## BlogPost（`content/{zh,en}/blog/*.md` front matter；collections `blog_zh`、`blog_en`）

002 只讀列表需要的欄位，schema 依 004 FR-11 定義，004 擴充。

| 欄位 | 型別 | 必填 | 002 用途 |
|---|---|---|---|
| `title` | string | ✔ | 顯示 |
| `description` | string | ✔ | 不顯示（004 列表用） |
| `date` | date（`YYYY-MM-DD`） | ✔ | 排序（新到舊）、顯示（依語系格式化，同 001 頁尾日期格式） |
| `tags` | `string[]` | ✔ | 顯示 `#tags` 的名稱；查不到時顯示 `id` |
| `draft` | boolean | | 預設 `false`；`true` 的文章不出現 |
| `external` | string（URL） | | 有值時連到外部網址（新分頁）並標示「外部」；沒有值時連到 `/blog/<slug>` |

### 查詢（FR-9）

`blog_<lang>`、`draft = false`、依 `date` 由新到舊、最多 3 篇。0 篇時整個區塊（標題與「看全部文章 →」）不輸出。

## 頁面內容來源（001 的 `definePageMeta({ contentSources })`）

首頁頁尾「最後更新日期」的來源：`data/profile.yml`、`data/now.yml`、`data/services.yml`、`data/travel.yml`、`content/{locale}/blog/`（目錄底下任一檔案；001 的 `latestUpdate` 需要支援目錄前綴，實作時確認）。

## 介面文案（`locales/zh-TW.json`、`locales/en.json`）

002 新增的文案鍵：

| 鍵 | 用途 |
|---|---|
| `home.intro.resume`、`home.intro.contact` | 「經歷 →」「聯絡 →」 |
| `home.avatarAlt` | 大頭照替代文字（帶入姓名） |
| `home.now.reading`、`home.now.travel`、`home.now.learning` | 泡泡文案（見上） |
| `home.now.label` | 泡泡的 `aria-label`（「最近在做的事」） |
| `home.posts.title`、`home.posts.all` | 「最新文章」「看全部文章 →」 |
| `post.external` | 「外部」標示（004 共用） |
| `home.services.title`、`home.services.contact` | 「提供的服務」「聊聊合作 →」 |
| `common.newTab` | 「（在新分頁開啟）」螢幕閱讀器文字 |
| `home.travel.title`、`home.travel.count`、`home.travel.mapAlt` | 旅行足跡標題、國家數文字、地圖替代文字 |
