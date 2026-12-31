# 003 關於我：Data Model

所有資料都在建置時讀取，沒有後端或資料庫。

- **文字欄位**：除非另外註明，一律是 `Localized = { zh: string, en: string }`，兩個都必填、不可空白，依目前語系顯示（同 002）。
- **Markdown 內容**：中英文各一個檔案，欄位直接寫該語系的字串。

**驗證**：不符合規則就建置失敗，錯誤訊息包含檔案路徑、項目索引與欄位，例如：
- `data/talks.yml talks[2].date：2026-02-30 不是有效日期`
- `content/zh/projects/a.md tech[1]：vuejs 不在 data/tags.yml`

負責檢查的地方：

| 資料 | 檢查者 |
|---|---|
| `data/*.yml` | `modules/site-data.ts`（同 002） |
| `content/` 的 front matter | `modules/content-validate.ts`（新增，research R5） |

## About（`content/{zh,en}/about.md`）

中英文各一個檔案，collection 是 `about_zh`、`about_en`。每個 collection 只有一筆，用 `.first()` 取得（單一檔案的來源沒有萬用字元，Nuxt Content 存的路徑是 `/zh/about`，所以不用路徑查詢）。

### front matter

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `title` | string | ✔ | 頁面 `<title>`，例如「關於我」 |
| `description` | string | ✔ | meta description。中文 ≤ 80 字、英文 ≤ 160 字元 |
| `headline` | string | ✔ | 頭部 H1 下方的一句話身分（FR-1），例如「軟體工程師，從教育現場走到工程端」。職稱只顯示在關於我頭部。中文 ≤ 30 字、英文 ≤ 80 字元 |

### 內文

- 第一人稱故事（FR-1a），**2–4 個段落**：以自己的故事為主，可以帶到代表性的成果；完整清單放 `resume.yml` 的 `work`、`volunteer`（內容規範，建置不檢查）。
- 不可以有標題（`#`～`######`）：H1 是姓名，各區塊的 H2 由頁面輸出。
- 可以有連結、粗體等行內格式。

## Project（`content/{zh,en}/projects/*.md`，003 建立，005 擴充）

- **collection**：`projects_zh`、`projects_en`。
- **網址**：`/projects/<檔名>`，英文版加 `/en`。
- **檔名**：英文小寫、數字與 `-`（007 FR-4a）。

欄位依 005 FR-8：

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `title` | string | ✔ | 卡片名稱 |
| `summary` | string | ✔ | 一句說明。中文 ≤ 40 字、英文 ≤ 100 字元 |
| `cover` | string | ✔ | `public/` 底下的路徑，不含副檔名，例如 `/images/projects/hannahtw`。`.avif` 與 `.webp` 都要存在 |
| `coverAlt` | string | ✔ | **新增**（research R4）。封面的替代文字（005-AC4） |
| `category` | `('work' \| 'oss' \| 'community' \| 'design')[]` | ✔ | 至少一個，不可重複（005 FR-2） |
| `tech` | string[] | ✔ | 每個都必須是 `data/tags.yml` 的 `id`（005 FR-9） |
| `period` | string | ✔ | `YYYY-MM – YYYY-MM` 或 `YYYY-MM – 至今`（英文版 `YYYY-MM – present`）。中間是 en dash `–`，前後各一個空格 |
| `role` | string | ✔ | |
| `featured` | boolean | | 預設 `false` |
| `order` | number | ✔ | 整數，數字小的在前 |
| `links` | `{ label: string, url: string }[]` | ✔ | 至少一個；`url` 是 `https://` 開頭（005 FR-8、AC11） |

內文（背景、角色、挑戰與解法、成果）的段落規則屬於 005，003 不檢查。

### 精選作品的挑選（`pickFeatured`，FR-4）

1. 只取 `featured: true` 的作品。
2. 依 `order` 由小到大排序；`order` 相同時，依 `period` 的開始年月由新到舊（005 FR-1）。
3. 取前 3 個。

| 精選作品數 | 顯示 |
|---|---|
| 0 | 整個區塊（含標題與「看全部作品」）不輸出（003-AC7） |
| 1～3 | 全部顯示 |
| ≥ 4 | 只顯示排序後的前 3 個（003-AC5） |

## Skill（`data/skills.yml`）

檔案內容是 `Skill[]`，**至少 1 筆、不設上限**，顯示順序就是檔案順序（FR-11、003-AC8）。

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `label` | Localized | ✔ | 粗體類別，例如「Vue / Nuxt」。中文 ≤ 20 字、英文 ≤ 40 字元 |
| `items` | `(string \| Localized)[]` | ✔ | 至少 1 個、最多 12 個。字串代表中英相同（例如 `Vue 3`）；有語系差異時寫 `{ zh, en }`。每個 ≤ 40 字元；寫成 `{ zh, en }` 時兩個語系各自計算 |

顯示時 `items` 以「、」（英文 `, `）連接。

## Resume（`data/resume.yml`，2026-12-30 由 006 併入）

檔名沿用 `resume.yml`，只由 003 使用。由 site-data 模組的 `validateResume()` 在建置時檢查。

| 欄位 | 型別 | 必填 | 規則 | 用途 |
|---|---|---|---|---|
| `work` | `WorkItem[]` | ✔ | 至少 1 筆 | FR-2 |
| `writing` | `WritingItem[]` | | 沒有這個欄位等於 0 筆 | FR-6 |
| `volunteer` | `VolunteerItem[]` | | 沒有這個欄位等於 0 筆 | FR-7 |
| `certifications` | `CertificationItem[]` | | 沒有這個欄位等於 0 筆 | FR-7a |

- **移除** `years`、`title`（006 的總年資、期望職位）。檔案裡還有這兩個欄位時建置失敗，訊息提示刪除，避免留下沒人用的資料。
- 年月欄位（`start`、`end`、`date`）一律是加引號的 `"YYYY-MM"` 字串，不是字串的值（例如 `2023`）會報錯。

**WorkItem**（FR-2）：

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `company` | Localized | ✔ | 公司或組織。中文 ≤ 30 字、英文 ≤ 60 字元 |
| `url` | string | | 公司官網，`https://` 開頭；有填時公司名稱連到官網（新分頁） |
| `role` | Localized | ✔ | 中文 ≤ 30 字、英文 ≤ 60 字元 |
| `start` | string | ✔ | `YYYY-MM` |
| `end` | string | | `YYYY-MM`，不可早於 `start`；不填代表目前在職 |
| `highlights` | `Localized[]` | ✔ | 2～5 點；每點中文 ≤ 80 字、英文 ≤ 200 字元 |

排序（`sortWork`）：`start` 新到舊；`start` 相同時沒有 `end` 的排前面。

**VolunteerItem**（FR-7）：

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `name` | Localized | ✔ | 活動或組織，例如 COSCUP；中文 ≤ 40 字、英文 ≤ 40 字元 |
| `role` | Localized | ✔ | 擔任職務；中文 ≤ 30 字、英文 ≤ 80 字元 |
| `years` | `number[]` | ✔ | 至少 1 個，每個 2000～2100 的整數，不可重複 |
| `highlights` | `Localized[]` | | 1～5 點，每點一行；每點中文 ≤ 80 字、英文 ≤ 200 字元。舊的 `note` 欄位會報錯，提示改用 `highlights` |

排序（`sortVolunteer`）：`max(years)` 新到舊。

**年份顯示**（`formatVolunteerYears(years, lang)`，FR-7、003-AC15）：先由大到小排序，連續的年份合併成一段；一段只有 1 年時寫年份，2 年以上寫「最小–最大」（en dash，前後不空格）；各段由新到舊，用「、」（英文 `, `）連接。例：`[2021, 2023, 2024, 2025]` → `2023–2025、2021`。

**CertificationItem**（FR-7a）：

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `name` | Localized | ✔ | 中文 ≤ 40 字、英文 ≤ 100 字元 |
| `issuer` | Localized | ✔ | 中文 ≤ 30 字、英文 ≤ 80 字元 |
| `date` | string | ✔ | `YYYY-MM`（取得年月） |
| `url` | string | | `https://` 開頭（驗證連結） |

排序（`sortCertifications`）：`date` 新到舊。

**年月顯示**（`formatYearMonth(ym, lang)`）：中文 `2023/04`、英文 `Apr 2023`；`<time datetime>` 用原本的 `YYYY-MM`。

**WritingItem**：

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `title` | Localized | ✔ | 系列名稱。中文 ≤ 40 字、英文 ≤ 100 字元 |
| `url` | string | ✔ | `https://` 開頭 |
| `note` | Localized | | 補充說明，例如「Modern Web 組佳作」。中文 ≤ 40 字、英文 ≤ 100 字元 |

**排序**：依檔案順序，不分年份。舊的 `year` 欄位會報錯，提示刪除。

## Talk（`data/talks.yml`）

檔案內容是 `Talk[]`，可以是空陣列。

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `date` | string | ✔ | `YYYY-MM-DD`，必須是真實存在的日期 |
| `event` | Localized | ✔ | 活動名稱，例如「Tech Book Community 讀書會」。中文 ≤ 40 字、英文 ≤ 100 字元 |
| `title` | Localized | ✔ | 題目。中文 ≤ 60 字、英文 ≤ 150 字元 |
| `links` | `{ label: Localized, url: string }[]` | | 每個 `url` 是 `https://` 開頭；`label` 例如「簡報」／「Slides」，中文 ≤ 10 字、英文 ≤ 24 字元 |

**排序（`sortTalks`）**：`date` 由新到舊；同一天維持檔案順序。

**日期顯示**：用 001 的 `formatLastUpdated`（中文 `2026/06/29`、英文 `Jun 29, 2026`）；`<time datetime>` 直接用原本的 `YYYY-MM-DD` 字串。`formatLastUpdated` 以台北時區格式化，`YYYY-MM-DD` 會被當成 UTC 午夜（台北早上 8 點），所以顯示的日期不會偏移。

## 沿用 002 的資料

| 資料 | 003 怎麼用 |
|---|---|
| Profile | H1 用 `name`；照片用 `avatar`；頭部連結用 `social`（`github`、`linkedin`）與 `email`（research R2） |
| Service | 和首頁相同，含服務視窗（FR-8） |

2026-12-30 起不再使用 NowItem、Blog（「最近在做的事」「最新文章」區塊移除），`formatNowMonth` 刪除。

## 介面文案（locales）

| 鍵 | 用途 |
|---|---|
| `about.intro.email` | 「Email」 |
| `about.work.title` | 「工作經歷」／「Work experience」（原 `resume.work.title`） |
| `about.work.present` | 「至今」／「Present」（原 `resume.present`） |
| `about.skills.title` | 「專業技術」／「Skills」 |
| `about.projects.title`、`about.projects.all` | 「精選作品」「看全部作品 →」／「Featured projects」「All projects →」 |
| `about.talks.title` | 「內外部演講」／「Talks & sharing」 |
| `about.writing.title` | 「寫作」／「Writing」 |
| `about.community.title` | 「社群與證照」／「Community & certifications」 |
| `about.community.volunteer` | 「社群志工」／「Community」（H3 小標） |
| `about.community.certifications` | 「證照」／「Certifications」（H3 小標） |
| `about.community.verify` | 「驗證」／「Verify」（原 `resume.certifications.verify`） |
| `about.services.title`、`about.services.subtitle` | 「提供的服務」與 FR-8 的副標 |

**刪除**：`about.now.title`、`resume.*`（006 的所有鍵）、`nav.resume`、`home.intro.resume`。
