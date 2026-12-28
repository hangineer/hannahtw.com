# 007 多語系（中文／英文）

- 版本：MVP
- 對應 PRD：F10

## 目標
讓海外招募方與朋友能讀英文版；中文為預設。

## Clarifications

### Session 2026-12-11
- Q: 同一篇內容的中英文版怎麼配對？ → A: 用相同檔名配對（`content/zh/blog/nuxt-i18n.md` ↔ `content/en/blog/nuxt-i18n.md`）；檔名即網址代號，一律英文小寫加連字號。
- Q: 只有中文、還沒翻譯的內容在英文版怎麼處理？ → A: 不會有這種情況；所有內容中英文一定成對上線，語系切換一律跳到對應語言的同一篇。
- Q: 要不要依瀏覽器語言自動跳轉、記住訪客的語言選擇？ → A: 自動跳轉並記住選擇，但只有在訪客同意 Cookie 後才記住。

### Session 2026-12-24
- Q: 草稿文章是否也要中英成對才能建置？ → A: 草稿不檢查成對；只要有一邊不是草稿，兩邊都要存在。
- Q: 只有中文的外部文章在英文版怎麼處理？ → A: 外部文章不檢查成對；每個語系只列出自己資料夾裡的外部文章。
- Q: `data/*.yml` 的文字欄位缺 `zh` 或 `en` 時怎麼處理？ → A: 建置失敗，列出缺少的檔案與欄位路徑。
- Q: 兩邊都存在、但一邊已發布另一邊是草稿時怎麼處理？ → A: 算缺少，建置失敗。

## 功能需求
- FR-1：中文（zh-TW）為預設語系，網址無前綴；英文網址前綴 `/en`。
- FR-2：語系切換保留目前頁面（例如 `/resume` ↔ `/en/resume`），並保留查詢字串與 hash（例如 `/blog?tag=vue` → `/en/blog?tag=vue`）。例外：`/blog/page/N` 在另一語系沒有第 N 頁時，語系切換與 hreflang 都指向另一語系的 `/blog`。
- FR-3：`<html lang>`、`hreflang`、canonical 依語系正確輸出。404 頁只輸出 `<html lang>`，不輸出 hreflang 與 canonical（同 001）。
- FR-4：所有介面文字放在 `locales/zh-TW.json`、`locales/en.json`；內容放在 `content/zh/`、`content/en/`。`content/zh/`、yml 的 `zh` 欄位都對應 zh-TW。
- FR-4a：中英文內容以**相同檔名**配對（例如 `content/zh/blog/nuxt-i18n.md` ↔ `content/en/blog/nuxt-i18n.md`），適用文章、作品等所有內容。檔名即網址代號，只能用英文小寫、數字與連字號；不符合時建置失敗。
- FR-4b：`data/*.yml` 的每個文字欄位都分 `zh`／`en`（見 002）；任一欄位缺 `zh` 或 `en` 時建置失敗，列出檔案與欄位路徑。選填欄位可以整個省略；有填就必須 `zh`、`en` 都有。
- FR-5：所有內容中英文一定成對：`content/zh/` 的每個檔案在 `content/en/` 都要有同檔名的檔案，反之亦然；缺任何一邊時建置失敗並列出缺少的檔案。例外：只有一邊存在、且那一邊是 `draft: true` 時不檢查；只要有一邊不是草稿，另一邊就必須存在且不是草稿（另一邊是草稿也算缺少，因為正式網站不會輸出草稿）。外部文章（front matter 有 `external`，沒有站內文章頁）不檢查成對，每個語系只顯示自己資料夾裡的外部文章，適用 004 FR-4 的所有位置（列表、標籤篩選、首頁與關於我的最新文章、相關文章）。因此不需要「未翻譯」提示頁；有站內頁的內容，語系切換一律跳到對應語言的同一頁（外部文章沒有站內頁，草稿不會出現在正式網站）。
- FR-6：瀏覽器語言偵測只在進入根路徑 `/` 時生效：瀏覽器偏好語言為英文、且沒有已記住的選擇時，跳轉到 `/en`。「偏好英文」指依瀏覽器語言清單的順序，第一個中文或英文項目是英文（含 `en-GB` 等地區），例如 `ja, en` 會跳轉、`zh-TW, en` 不跳轉。「進入」指整頁載入；站內導航回到 `/`（點 logo、從 EN 切回中文）不偵測。搜尋引擎爬蟲（例如 Googlebot）不跳轉。其他網址（例如分享出去的 `/blog/xxx`）一律不跳轉，語言以網址為準。跳轉在畫面繪製前完成，不先顯示中文首頁。
- FR-7：訪客**同意 Cookie 後**，記住語言選擇（寫入語系 Cookie，保存一年）。「選擇」指在語系選單點選語言，直接開啟 `/en/...` 不算；按下「接受」時，記住當下頁面的語系。之後進入 `/` 時跳到記住的語言；切換語系時更新。未同意或拒絕時不寫入任何語系 Cookie，只依 FR-6 偵測、不記住。撤回同意時刪除語系 Cookie。語系 Cookie 的值不是 `zh-TW` 或 `en` 時，視為沒有記住，依 FR-6 偵測。008 完成前，以預先寫入同意狀態（`localStorage` 的 `hannahtw:consent`）的方式驗收；撤回時刪除 Cookie 待 008-AC5 一併驗收。

## 驗收標準
- **007-AC1** Given 我在 `/resume`，When 切換成 EN，Then 停在 `/en/resume`，`<html lang="en">`。
- **007-AC2** Then 除 404 外的每頁（含文章、作品內頁與分頁）都有指向另一語系的 `hreflang` 標籤。
- **007-AC3** Given `content/zh/blog/a.md` 存在但 `content/en/blog/a.md` 不存在，Then 建置失敗，錯誤訊息列出 `content/en/blog/a.md`。
- **007-AC3a** Given `content/zh/blog/b.md` 為 `draft: true` 且 `content/en/blog/b.md` 不存在，Then 建置成功；When 拿掉 `draft`，Then 建置失敗並列出 `content/en/blog/b.md`；Given 兩邊都存在、中文版已發布、英文版是 `draft: true`，Then 建置失敗並列出 `content/en/blog/b.md`。
- **007-AC3b** Given `content/zh/blog/c.md` 有 `external` 且 `content/en/blog/c.md` 不存在，Then 建置成功，`/blog` 列表有它、`/en/blog` 列表沒有它。
- **007-AC3c** Given `data/resume.yml` 的 `work[0].role` 只有 `zh`，Then 建置失敗，錯誤訊息列出 `data/resume.yml` `work[0].role.en`。
- **007-AC4** Given `content/zh/blog/nuxt-i18n.md` 與 `content/en/blog/nuxt-i18n.md` 都存在，When 在 `/blog/nuxt-i18n` 切換成 EN，Then 停在 `/en/blog/nuxt-i18n`，兩頁的 `hreflang` 互相指向。
- **007-AC5** Given 瀏覽器語言為英文、未同意 Cookie，When 開啟 `/`，Then 跳到 `/en`，瀏覽器中沒有語系 Cookie；When 開啟 `/blog/nuxt-i18n`，Then 停在中文版不跳轉。
- **007-AC6** Given 已同意 Cookie，When 切換成 EN 後關閉再開啟 `/`，Then 跳到 `/en`；Given 已同意且記住中文、瀏覽器語言為英文，When 開啟 `/`，Then 停在 `/`；Given 拒絕 Cookie，Then 瀏覽器中沒有語系 Cookie。
