# 001 全站框架：Data Model

001 用到的資料都在建置時讀取，沒有後端或資料庫。

## Profile（`data/profile.yml`）

全站共用的個人資料。001 用到 `name`、`email`、`social`；`intro`、`bio`、`avatar` 給 002、003 使用（規則以 `specs/002-home/data-model.md` 的 Profile 為準）。

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `name` | `{ zh: string, en: string }` | ✔ | 導覽列 Logo 固定顯示「Hannah Wang」（FR-1），這個欄位給版權宣告、結構化資料用 |
| `email` | string | ✔ | 必須是合法 Email；001-AC4 固定為 `hanforwork896@gmail.com` |
| `social` | `SocialLink[]` | ✔ | 至少包含 `linkedin`、`github` 各一筆（FR-7） |
| `intro` | `{ zh: string, en: string }` | ✔ | 一句介紹（002、003）；中文 ≤ 30 字、英文 ≤ 80 字元 |
| `bio` | `{ zh: string, en: string }` | ✔ | 補充說明（002 新增）；中文 ≤ 60 字、英文 ≤ 200 字元 |
| `avatar` | string | ✔ | `public/` 底下的路徑，**不含副檔名**（例如 `/images/avatar`）；`.avif`、`.webp` 都要存在（002 修改） |

### SocialLink

| 欄位 | 型別 | 規則 |
|---|---|---|
| `type` | `'linkedin' \| 'github'` | 決定圖示與 `aria-label` 文案 |
| `url` | string | `https://` 開頭 |

**驗證**：建置時檢查以上規則，不符合就建置失敗並指出欄位（和 004、005、009 的做法一致）。

## 主題偏好（瀏覽器 `localStorage`）

| 鍵 | 值 | 預設 | 寫入時機 |
|---|---|---|---|
| `hannahtw:theme` | `'dark' \| 'light'` | 沒有值時視為 `dark` | 使用者按切換按鈕時 |

- 屬於 008 FR-7a 允許同意前寫入的必要設定。
- 讀到非法值時視為 `dark`，並覆寫成合法值。

## 導覽連結（程式內常數）

順序固定，不放在資料檔（FR-2 規定順序與數量，屬於規格而不是內容）。

| `key` | 路徑 | 文案鍵 |
|---|---|---|
| `about` | `/about` | `nav.about` |
| `blog` | `/blog` | `nav.blog` |
| `projects` | `/projects` | `nav.projects` |
| `resume` | `/resume` | `nav.resume` |
| `travel` | `/travel` | `nav.travel` |（2026-12-15 加入，見 010）

**狀態**（R4）：對每個連結算出 `'page' | 'section' | null`：
- `page`：目前路徑（去掉 `/en`）等於連結路徑 → `aria-current="page"`
- `section`：目前路徑以「連結路徑 + `/`」開頭 → `aria-current="true"`
- `null`：其他情況，包括首頁

## 最後更新日期對照表（建置產物，`#last-updated`）

| 欄位 | 型別 | 說明 |
|---|---|---|
| key | string | repo 相對路徑，例如 `data/resume.yml`、`content/zh/about.md` |
| value | string | ISO 8601 日期時間（該檔案最後一次 commit） |

### 頁面內容來源（`definePageMeta`）

| 欄位 | 型別 | 說明 |
|---|---|---|
| `contentSources` | `string[]` | 這一頁依賴的檔案；`{locale}` 在執行時換成 `zh` 或 `en` |

- 頁尾顯示：所有來源中最新的日期。
- 沒有 `contentSources` 或對照表查不到任何來源 → 不顯示這一項（例如 404）。

## 介面文案（`locales/zh-TW.json`、`locales/en.json`）

001 新增的文案鍵：

| 鍵 | 用途 |
|---|---|
| `nav.about`、`nav.blog`、`nav.projects`、`nav.resume`、`nav.travel` | 導覽連結 |
| `site.description` | 預設 meta description（各頁可覆寫） |
| `nav.main` | `<nav>` 的 `aria-label` |
| `nav.skipToContent` | 「跳到主要內容」連結 |
| `nav.menu`、`nav.close` | 手機選單按鈕與關閉按鈕的 `aria-label` |
| `nav.language` | 語系切換的 `aria-label` |
| `theme.toLight`、`theme.toDark` | 主題切換按鈕的 `aria-label` |
| `footer.invite` | 聯絡區邀請文字 |
| `footer.copyright` | 版權宣告（含年份參數） |
| `footer.privacy` | 隱私權聲明連結 |
| `footer.cookieSettings` | Cookie 設定按鈕 |
| `footer.lastUpdated` | 「最後更新：{date}」 |
| `notFound.*` | 404 頁的標題、說明、連結文字（中英並列，兩個語系檔都有完整內容） |
