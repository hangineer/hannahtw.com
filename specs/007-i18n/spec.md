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

## 功能需求
- FR-1：中文（zh-TW）為預設語系，網址無前綴；英文網址前綴 `/en`。
- FR-2：語系切換保留目前頁面（例如 `/resume` ↔ `/en/resume`）。
- FR-3：`<html lang>`、`hreflang`、canonical 依語系正確輸出。
- FR-4：所有介面文字放在 `locales/zh-TW.json`、`locales/en.json`；內容放在 `content/zh/`、`content/en/`。
- FR-4a：中英文內容以**相同檔名**配對（例如 `content/zh/blog/nuxt-i18n.md` ↔ `content/en/blog/nuxt-i18n.md`），適用文章、作品等所有內容。檔名即網址代號，只能用英文小寫、數字與連字號；不符合時建置失敗。
- FR-5：所有內容中英文一定成對：`content/zh/` 的每個檔案在 `content/en/` 都要有同檔名的檔案，反之亦然；缺任何一邊時建置失敗並列出缺少的檔案。因此不需要「未翻譯」提示頁，語系切換一律跳到對應語言的同一頁。
- FR-6：瀏覽器語言偵測只在進入根路徑 `/` 時生效：瀏覽器偏好語言為英文、且沒有已記住的選擇時，跳轉到 `/en`；其他網址（例如分享出去的 `/blog/xxx`）一律不跳轉，語言以網址為準。
- FR-7：訪客**同意 Cookie 後**，記住語言選擇（寫入語系 Cookie），之後進入 `/` 時跳到記住的語言；切換語系時更新。未同意或拒絕時不寫入任何語系 Cookie，只依 FR-6 偵測、不記住。撤回同意時刪除語系 Cookie。

## 驗收標準
- **007-AC1** Given 我在 `/resume`，When 切換成 EN，Then 停在 `/en/resume`，`<html lang="en">`。
- **007-AC2** Then 每頁都有指向另一語系的 `hreflang` 標籤。
- **007-AC3** Given `content/zh/blog/a.md` 存在但 `content/en/blog/a.md` 不存在，Then 建置失敗，錯誤訊息列出 `content/en/blog/a.md`。
- **007-AC4** Given `content/zh/blog/nuxt-i18n.md` 與 `content/en/blog/nuxt-i18n.md` 都存在，When 在 `/blog/nuxt-i18n` 切換成 EN，Then 停在 `/en/blog/nuxt-i18n`，兩頁的 `hreflang` 互相指向。
- **007-AC5** Given 瀏覽器語言為英文、未同意 Cookie，When 開啟 `/`，Then 跳到 `/en`，瀏覽器中沒有語系 Cookie；When 開啟 `/blog/nuxt-i18n`，Then 停在中文版不跳轉。
- **007-AC6** Given 已同意 Cookie，When 切換成 EN 後關閉再開啟 `/`，Then 跳到 `/en`；Given 拒絕 Cookie，Then 瀏覽器中沒有語系 Cookie。
