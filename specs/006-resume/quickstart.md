# 驗證指南：006 經歷

> **已被 003 取代（2026-12-30）**，見 [006 spec](spec.md) 開頭說明。

證明經歷頁做完、可以上線的步驟。介面細節見 [contracts/ui-contract.md](contracts/ui-contract.md)，資料格式見 [data-model.md](data-model.md)。

## 前置條件

- `pnpm install` 已執行。
- `data/resume.yml` 有 006 的欄位（見 data-model）。
- E2E 用的 `tests/fixtures/data/resume.yml` 已補上 006 的欄位（research R6）。

## 1. 單元測試

```bash
pnpm test:unit
```

預期：`resume.test.ts`（排序、年月格式）與 `siteData.test.ts`（`validateResume` 的新欄位）全部通過。

## 2. 建置時的資料檢查

先各做一次錯誤，確認 `pnpm generate` 會失敗並指出位置，然後改回來：

| 改成 | 預期錯誤訊息包含 |
|---|---|
| `work: []` | `work：至少 1 筆` |
| 某筆工作經歷只留 1 點 `highlights` | `work[0].highlights` |
| 某筆工作經歷 `start: "2023-13"` | `work[0].start` |
| 某筆志工經歷 `years: []` | `volunteer[0].years` |

## 3. E2E

```bash
pnpm test:e2e tests/e2e/006-resume.spec.ts
```

| 驗收 | 測試做什麼 |
|---|---|
| 006-AC1 | 工作經歷依時間倒序排列，每筆有公司、職稱、起訖年月、≥ 2 點成果 |
| 006-AC2 | 模擬列印媒體：header、footer 隱藏，沒有橫向溢出，H1 是淺色主題的文字顏色，工作經歷是三欄 |
| 006-AC4 | 只用鍵盤：首頁 → Tab 到導覽列「經歷」→ Enter；在經歷頁 Tab 走過所有連結，每個焦點都看得見 |
| 006-AC5 | 中文版顯示「6 年經驗」、英文版顯示「6 years of experience」 |
| 006-AC6 | 區塊順序是 工作經歷 → 內外部演講 → 寫作 → 志工經歷 → 證照；沒有任何 `.pdf` 連結 |

也要確認既有測試沒有壞：001-AC3、001-AC8（`/resume` 頁尾日期）、003 全部。

## 4. 無障礙與效能

```bash
pnpm test:e2e tests/e2e/a11y.spec.ts   # 含 /resume，深淺兩色
pnpm generate && pnpm lhci             # 含 /resume、/en/resume
```

預期：axe 沒有違規；LHCI 四項 ≥ 95。

## 5. 人工檢查

1. `pnpm dev`，開 `/resume` 與 `/en/resume`，切換深淺色看一次。
2. 在深色主題下開瀏覽器列印預覽（或另存為 PDF）：淺色配色、沒有導覽列與頁尾、沒有一筆經歷被切在兩頁。
3. 確認 `.output/public/` 裡沒有任何履歷 PDF。

## 6. 上線前

- 把 `data/resume.yml` 的佔位內容換成正式內容；檢查工作經歷沒有內部系統名稱、架構細節或數據（憲章 VII）。
- `years` 每年手動更新。
