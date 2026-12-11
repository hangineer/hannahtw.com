# 007 多語系（中文／英文）

- 版本：MVP
- 對應 PRD：F10

## 目標
讓海外招募方與朋友能讀英文版；中文為預設。

## 功能需求
- FR-1：中文（zh-TW）為預設語系，網址無前綴；英文網址前綴 `/en`。
- FR-2：語系切換保留目前頁面（例如 `/resume` ↔ `/en/resume`）。
- FR-3：`<html lang>`、`hreflang`、canonical 依語系正確輸出。
- FR-4：所有介面文字放在 `locales/zh-TW.json`、`locales/en.json`；內容放在 `content/zh/`、`content/en/`。
- FR-5：英文版還沒翻譯的頁面或文章顯示「This page is not yet available in English」提示，並提供中文版連結，不顯示空白頁。
- FR-6：英文版優先翻譯首頁、經歷頁、作品集。

## 驗收標準
- **F10-AC1** Given 我在 `/resume`，When 切換成 EN，Then 停在 `/en/resume`，`<html lang="en">`。
- **F10-AC2** Then 每頁都有指向另一語系的 `hreflang` 標籤。
- **F10-AC3** Given 某篇文章只有中文，When 開啟英文版網址，Then 顯示未翻譯提示與中文版連結。
