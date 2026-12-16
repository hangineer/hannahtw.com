# 009 旅行足跡：Quickstart（驗證指南）

- 介面見 [contracts/ui-contract.md](contracts/ui-contract.md)。
- 資料格式見 [data-model.md](data-model.md)。
- 設計決定見 [research.md](research.md)。

## 前置條件

- 001、002、003 已完成（導覽、site-data、travel-map 模組）。
- Node 24（`Intl.DisplayNames` 需要完整的 ICU，Node 官方版本預設就有）、pnpm 12。

## 1. 建置時檢查

```bash
pnpm generate
```

預期：建置成功。接著分別改壞以下資料，每次都要**建置失敗**並指出檔案與欄位，測完還原：

| 改法 | 預期錯誤 |
|---|---|
| `data/travel.yml` 加一筆 `code: ZZ` | `code：ZZ 不是 ISO 3166-1 代碼`（002 既有） |
| 加一筆洲別對照表沒有的代碼（例如 `code: AQ`） | `code：AQ 不在洲別對照表，請在 modules/travel-geo.ts 補上` |

## 2. 建置輸出檢查

```bash
ls .output/public/travel/index.html .output/public/en/travel/index.html
grep -c '<h1' .output/public/travel/index.html                 # 1
grep -o '中国\|台湾省\|Province of China' .output/public/travel/index.html .output/public/en/travel/index.html   # 沒有輸出
ls .output/public/__e2e 2>/dev/null && echo "❌" || echo "✅ 正式建置沒有測試頁"
```

## 3. 自動測試

```bash
pnpm lint && pnpm typecheck
pnpm test:unit        # countCities、groupByContinent、國名覆寫、洲別檢查
pnpm test:e2e         # 009-AC1～AC5、AC7、FR-2、FR-5、FR-8、axe；001、002、003 也要通過
pnpm generate && pnpm lhci   # /travel、/en/travel 四項 ≥ 95，JS ≤ 153,600 bytes
```

| 驗收 | 測試頁 | 重點 |
|---|---|---|
| 009-AC1 | 任一頁、`/travel` | 導覽最後是「旅行足跡」；在 `/travel` 時 `aria-current="page"` |
| 009-AC2 | `/travel` | 「去過 3 個國家／地區、7 座城市」 |
| 009-AC3 | `/travel`、`/en/travel`、`/__e2e/travel/multi` | 亞洲分組；台灣第一個且標示為「家」；香港顯示「香港」／「Hong Kong」；洲依序是亞洲、歐洲、北美洲 |
| 009-AC5 | `/travel`（不執行 JS） | 統計與清單的代碼和 fixture 一致 |
| 009-AC4 | `/travel` | 日本旁有 IG 連結（新分頁、`rel="noopener"`）；香港沒有 |
| 009-AC8 | Vitest `siteData.test.ts` | 代碼不在洲別對照表時回傳錯誤（建置失敗另見 §1） |
| 首頁 | `/` | 沒有旅行足跡區塊 |
| FR-5 | `/travel` | 沒有年份 |
| 009-AC7 | `/__e2e/travel/empty` | 0 個國家、0 座城市；「還沒有旅行紀錄」 |

## 4. 手動檢查

| 項目 | 怎麼做 | 預期 |
|---|---|---|
| 009-AC5 | 在 `data/travel.yml` 加一個新國家（例如 `KR`）後 `pnpm generate` | 統計、地圖、清單都更新，不用改元件；測完還原 |
| 版面 | 375、768、1280 | 洲 1 → 2 → 2 欄；地圖不超出畫面 |
| 深淺色 | 切換主題 | 地圖換成對應的那張；「家」標示看得清楚 |
| 英文版 | `/en/travel` | 國名、洲名、城市都是英文 |
| 導覽 | 手機選單 | 最後一個是「旅行足跡」 |

## 檢查紀錄（2026-12-15）

| 項目 | 結果 |
|---|---|
| lint、typecheck | 0 錯誤 |
| 單元測試 | 130 通過 |
| 完整 E2E | 147 通過、9 略過（另更新 `focus.spec.ts`：導覽變成五個連結） |
| 改壞資料 | `ZZ`、`AQ` 都讓建置失敗，訊息指出 `[9].code` 與要補的檔案 |
| 009-AC5 手動 | 加 `KR` 後統計變成 9 國、17 城，清單有首爾，地圖韓國塗色；已還原 |
| 正式建置 | 兩頁都有、1 個 h1、沒有簡體國名、沒有 `__e2e` |
| LHCI `/travel`、`/en/travel` | 效能 100、無障礙 100、最佳做法 96、SEO 100；JS 141,093 bytes；LCP 1.9 s／1.3 s；CLS 0 |
| 截圖 375、768、1280，深淺兩色 | 洲 1 欄 → 2 欄；地圖不超出；「家」標示清楚；英文版國名、洲名、城市都是英文 |
| 鍵盤 Tab | 跳到主要內容 → Logo → 五個導覽連結 → 語系 → 主題 → 頁尾 |
