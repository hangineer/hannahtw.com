# 資料模型：007 多語系

## 語系（Locale）

| code | language | 網址前綴 | 內容資料夾 | 介面文字 |
|---|---|---|---|---|
| `zh-TW`（預設） | `zh-TW` | 無 | `content/zh/` | `locales/zh-TW.json` |
| `en` | `en` | `/en` | `content/en/` | `locales/en.json` |

`data/*.yml` 的文字欄位用 `{ zh, en }`（型別 `Localized`），`zh` 對應 `zh-TW`。

## 內容配對（ContentPair）

以「資料夾 + 檔名」配對：`content/zh/blog/<slug>.md` ↔ `content/en/blog/<slug>.md`，`projects/` 相同，`about.md` 各一份。

| 規則 | 不符合時 |
|---|---|
| 檔名 `^[a-z0-9]+(-[a-z0-9]+)*\.md$`（即網址代號） | 建置失敗（既有） |
| 兩邊都要存在 | 建置失敗，列出缺少的路徑 |
| 例外：只有一邊、且那一邊 `draft: true` | 不檢查 |
| 兩邊都存在、一邊已發布、另一邊 `draft: true` | 建置失敗（草稿不會輸出，等於缺少） |
| 例外：有 `external` 的文章 | 不檢查；只出現在自己語系的列表 |

## 同意狀態（ConsentState）

- 儲存：`localStorage["hannahtw:consent"]`，值 `granted` 或 `denied`；沒有這個鍵 = `unset`。
- 狀態轉換：`unset → granted | denied`；`granted ↔ denied`（頁尾「Cookie 設定」，008）。
- `unset` 與 `denied` 的行為相同（不寫語系 Cookie）。

## 語系記憶 Cookie（LocaleCookie）

| 欄位 | 值 |
|---|---|
| 名稱 | `hannahtw_lang` |
| 值 | `zh-TW` 或 `en`（其他值視為沒有） |
| 屬性 | `Path=/; Max-Age=31536000; SameSite=Lax; Secure` |

| 事件 | 同意狀態 | 動作 |
|---|---|---|
| 在語系選單選語言 | `granted` | 寫入所選語系 |
| 在語系選單選語言 | `unset`／`denied` | 不動作 |
| 同意狀態變成 `granted` | — | 寫入目前頁面語系 |
| 同意狀態變成 `denied` | — | 刪除 |

## 根路徑跳轉判斷（RootRedirect）

輸入：`userAgent`、`cookie`（`hannahtw_lang` 的值）、`languages`（`navigator.languages`）。輸出：`'/en'` 或 `null`。

1. `userAgent` 符合爬蟲 → `null`
2. `cookie === 'en'` → `'/en'`；`cookie === 'zh-TW'` → `null`
3. `languages` 中第一個以 `zh` 或 `en` 開頭（不分大小寫）的項目以 `en` 開頭 → `'/en'`
4. 其他 → `null`

## yml 語言欄位錯誤（FR-4b）

格式：`<檔案> <欄位路徑>.<zh|en>：缺少中文／缺少英文`，例如 `data/resume.yml work[0].role.en：缺少英文`。
