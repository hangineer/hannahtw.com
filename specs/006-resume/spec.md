# 006 經歷 `/resume`

- 版本：MVP
- 對應 PRD：F02、F03

## 目標
讓招募方一頁看完 Hannah 的經歷，並能下載 PDF 放進招募流程。

## Clarifications

### Session 2026-12-11
- Q: 首頁要不要放下載履歷的按鈕（`resume_download` 的 `source: home`）？ → A: 不放；下載只在經歷頁，`source` 只保留 `resume`。
- Q: 總年資手寫還是自動計算？ → A: 在 `resume.yml` 手寫（例如 `years: 6`），和 PDF 一起更新。

## 使用者故事
- 身為招募方，我想從導覽列一步進到經歷頁並下載 PDF。
- 身為海外招募方，我想下載英文版 PDF。

## 功能需求

### 線上履歷（F02）
- FR-1：標題列顯示姓名、總年資、期望職位，以及「下載 PDF（中／英）」按鈕。總年資取自 `resume.yml` 的 `years`（手寫整數，更新 PDF 時一起更新），畫面顯示為「6 年經驗」／「6 years of experience」。
- FR-2：區塊依序為：工作經歷 → 教學與社群 → 寫作 → 學歷與證照 → 志工經歷。
- FR-3：工作經歷以時間軸由新到舊排列，每筆含公司、職稱、起訖年月、2–4 點成果。
- FR-4：教學與社群列出六角學院、The Mentorship、JSDC、COSCUP、VConf 等。
- FR-5：寫作列出 iThome 鐵人賽各屆系列連結。資料放在 `resume.yml` 的 `writing`，與 003 的「寫作」區塊共用（2026-12-15 加入）。
- FR-6：列印樣式：隱藏導覽列、頁尾與 Cookie 橫幅，版面不破版。

### PDF 下載（F03）
- FR-7：提供中、英兩份 PDF，檔名格式 `Hannah-Wang-Resume-YYYY-MM.pdf`（英文版加 `-en`）。
- FR-8：點擊下載時送出 `resume_download` 事件（`lang: zh|en`, `source: resume`）。下載按鈕只出現在經歷頁，首頁不放。

### 內容格式
- FR-9：所有內容放在 `data/resume.yml`；PDF 放在 `public/resume/`，檔名與 `resume.yml` 裡的設定一致。

## 驗收標準
- **006-AC1** Then 工作經歷依時間倒序排列，每段包含公司、職稱、起訖年月與至少 2 點成果。
- **006-AC2** When 從瀏覽器列印經歷頁，Then 導覽列與頁尾隱藏，版面無破版。
- **006-AC3** When 點下載，Then 2 秒內開始下載，檔名符合格式，且送出一次 `resume_download` 事件。
- **006-AC4** 只用鍵盤可完成「首頁 → 經歷 → 下載履歷」。
- **006-AC5** Given `resume.yml` 的 `years: 6`，Then 中文版標題列顯示「6 年經驗」、英文版顯示「6 years of experience」。
