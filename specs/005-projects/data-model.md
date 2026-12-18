# 005 作品集：資料模型

## Project（`content/{zh,en}/projects/<slug>.md`）

front matter 的欄位與檢查沿用 003（`schemas/content.ts` 的 `projectSchema`），本功能新增內文規則與建置時算出的 `ogImage`。

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `title` | string | ✓ | 作品名稱，詳細頁 H1 與 `<title>` |
| `summary` | string | ✓ | 一句說明（中文 40 字、英文 100 字以內），卡片與 `description` |
| `cover` | string | ✓ | `/` 開頭、不含副檔名；`public/<cover>.avif` 與 `.webp` 必須存在 |
| `coverAlt` | string | ✓ | 封面替代文字 |
| `category` | string[] | ✓ | 至少 1 個、不可重複，只能是 `work`、`oss`、`community`、`design`（FR-2） |
| `tech` | string[] | ✓ | 每個都要是 `data/tags.yml` 的 `id`（FR-9） |
| `period` | string | ✓ | `YYYY-MM – YYYY-MM` 或 `YYYY-MM – 至今`（英文 `present`） |
| `role` | string | ✓ | 我的角色，資訊列顯示 |
| `featured` | boolean | ✓ | 關於我頁的精選作品（003） |
| `order` | number | ✓ | 排序，小的在前 |
| `links` | `{ label, url }[]` | ✓ | 至少 1 個；`url` 是 `https://` 網址 |
| `ogImage` | string | 建置時算出 | `public/<cover>.jpg` 存在時為 `<cover>.jpg`，否則沒有這個欄位（FR-10、research R7）。不要手寫 |

**內文規則**（FR-8、research R6）：

- 所有 H2 必須剛好依序是該語系的 4 個標題，不能有其他 H2、不能有 H1；H2 底下可以有 H3、清單、圖片等一般 Markdown。

| 語系 | 4 個 H2（依序） |
|---|---|
| zh | `背景`、`我的角色`、`技術挑戰與解法`、`成果` |
| en | `Background`、`My Role`、`Challenges & Solutions`、`Outcome` |

- 在職專案的「技術挑戰與解法」只寫問題類型與做法（FR-7、憲章 VII）。這條靠人工檢查，建置不檢查。

**排序**：`compareProjects`（`app/utils/project.ts`）：`order` 小的在前；相同時 `period` 開始年月新的在前。列表、上一個／下一個、精選作品都用它。

## ProjectSummary（`useProjectIndex()` 回傳）

`ProjectCard.vue` 的 `ProjectSummary` 加上 `category: string[]`：`path`、`title`、`summary`、`cover`、`coverAlt`、`category`、`tech`、`order`、`period`、`featured`。

## Category

固定 4 個：`PROJECT_CATEGORIES = ["work", "oss", "community", "design"]`（`schemas/content.ts`，已存在）。顯示名稱在 `locales/*.json` 的 `projects.category.<id>`，顯示在作品列表的卡片上（FR-2）。

## 純函式（`app/utils/project.ts`、`app/utils/blog.ts`）

| 函式 | 輸入 → 輸出 | 用途 |
|---|---|---|
| `compareProjects(a, b)` | 已存在 | 排序 |
| `neighbors(projects, path)` | 已排序的作品與目前路徑 → `{ prev?, next? }` | FR-5、AC5、AC6 |
| `tagsWithPosts(posts)`（blog.ts） | 文章摘要 → 有文章的標籤 id `Set` | FR-9、AC9 |

## 新增文案（`locales/*.json` 的 `projects`）

| key | zh | en |
|---|---|---|
| `projects.title` | 作品 | Projects |
| `projects.description` | Hannah 做過的作品，以及在其中扮演的角色。 | Projects Hannah has worked on and the role she played. |
| `projects.listTitle` | 作品列表 | Project list |
| `projects.category.work` | 工作 | Work |
| `projects.category.oss` | 開源 | Open source |
| `projects.category.community` | 社群 | Community |
| `projects.category.design` | 設計 | Design |
| `projects.empty` | 還沒有作品 | No projects yet |
| `projects.period` | 期間 | Period |
| `projects.role` | 角色 | Role |
| `projects.tech` | 技術 | Tech |
| `projects.links` | 連結 | Links |
| `projects.nav` | 其他作品 | More projects |
| `projects.prev` | 上一個 | Previous |
| `projects.next` | 下一個 | Next |

英文 `description` 的人稱待 Hannah 確認。
