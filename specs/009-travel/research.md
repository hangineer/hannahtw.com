# Research: 009 旅行足跡

依 [plan.md](plan.md) 的 Technical Context 整理。每一項都寫：決定、理由、考慮過的其他做法。

## R1. 頁面組成

- **決定**：新增 `app/pages/travel.vue`，由上而下是 H1 + TravelFootprint（統計、地圖、依洲別的清單）。
- **理由**：地圖的深淺兩張圖與切換 CSS 只寫一份；頁面本身只負責排版。
- **考慮過**：統計、地圖、清單各拆一個元件：每個都很小，拆開反而要在多個檔案間來回看。

## R2. 國名（FR-3，Clarification Q1）

- **決定**：
  - 在建置時用 Node 內建的 `new Intl.DisplayNames(['zh-TW'], { type: 'region' })` 與 `['en']` 產生國名。
  - 覆寫表（`modules/travel-geo.ts` 的 `NAME_OVERRIDES`）優先：`HK` → 香港／Hong Kong、`MO` → 澳門／Macau。
  - site-data 模組把 `travel.yml` 裡每個代碼的國名放進虛擬模組 `#travel-geo`，頁面只讀結果。
- **理由**：
  - 實測（Node 24）：`TW` → 台灣／Taiwan、`TH` → 泰國、`KR` → 南韓，只有 `HK`、`MO` 是「中國香港特別行政區」這種長名稱，覆寫兩筆即可。
  - 在建置時算好，產生的 HTML 和瀏覽器接手後的畫面一致，不受訪客瀏覽器的國名資料影響。
- **考慮過**：
  - i18n-iso-countries（已安裝）：只有簡體，`TW` 是「中国台湾省」。
  - world-countries、countries-list：同樣沒有繁中。
  - 在 `travel.yml` 手寫國名：每筆都要多寫一個欄位。

## R3. 洲別對照表（FR-3a，Clarification Q2）

- **決定**：
  - `modules/travel-geo.ts` 的 `CONTINENT`：`Record<string, Continent>`，`Continent` 是 `asia | europe | north-america | south-america | oceania | africa`。
  - 先收錄亞洲、歐洲、美洲、大洋洲常見的旅遊目的地，以及目前 `travel.yml` 的所有代碼。
  - site-data 檢查 `travel.yml` 時，代碼不在 `CONTINENT` 就建置失敗，訊息是 `data/travel.yml [3].code：XX 不在洲別對照表，請在 modules/travel-geo.ts 補上`。
  - 洲名放在 locales（`travel.continent.asia` 等）。
- **理由**：
  - 沒有現成的繁中套件提供洲別；對照表是規格常數（同導覽連結），放在程式裡而不是資料檔。
  - 只收錄需要的代碼，表格小、容易檢查；缺少時建置失敗，不會默默放錯洲。
- **考慮過**：收錄全部 249 個代碼：手寫容易出錯，大部分用不到。
- **注意**：土耳其、俄羅斯這類跨洲國家，對照表裡先註明採用的洲（土耳其 → 亞洲、俄羅斯 → 歐洲）。

## R4. 統計與排序（FR-1、FR-3a）

- **決定**：
  - `countVisited`（002 既有）：N，不算台灣。
  - `countCities(places)`：M，所有地點的城市數加總，包含台灣。
  - `groupByContinent(places, continentOf)`：
    1. 依洲分組，洲內維持 `travel.yml` 順序。
    2. 台灣移到亞洲第一個。
    3. 洲依「去過的國家數（不含台灣）」由多到少排，相同時依固定順序：亞洲、歐洲、北美、南美、大洋洲、非洲。
    4. 沒有國家的洲不輸出。只有台灣時，亞洲照樣輸出（國家數 0，排在固定順序的位置）。
- **理由**：純函式，可以直接寫單元測試覆蓋 009-AC3 的排序例子。

## R5. 地圖（FR-2）

- **決定**：
  - 沿用 `modules/travel-map.ts` 產生的 `/images/travel-map-{dark,light}.svg`，不改畫法。
  - 地圖在第一個畫面，`<img>` 不延遲載入（`loading="eager"`）。
  - 替代文字用 `travel.mapAlt`。
  - 深淺兩張圖的切換 CSS（依 `<html data-theme>`）放在 TravelFootprint。
  - travel-map 模組在 `E2E_FIXTURES=1` 時改讀 `tests/fixtures/data/travel.yml`，地圖與清單用同一份資料。
- **理由**：建置時畫好，瀏覽器不用載入 d3；這頁地圖在上方，延遲載入會讓 LCP 變慢。

## R6. 導覽（009-AC1）

- **決定**：
  - `NAV_LINKS` 加 `{ key: 'travel', path: '/travel', labelKey: 'nav.travel' }`；手機選單共用同一份清單。
  - 001 的 E2E（001-AC1）改成五個連結。
- **理由**：spec 001 FR-2 已經改了，程式和測試跟著改。

## R7. 空狀態（FR-7）

- **決定**：`travel.yml` 是空陣列時：
  - 統計顯示「去過 0 個國家／地區、0 座城市」。
  - 地圖照常顯示（全部是未去過的顏色）。
  - 清單位置顯示 `<p>` 還沒有旅行紀錄。
- **E2E**：用 `/__e2e/travel/empty` 測試頁，把空陣列傳給 TravelFootprint。

## R8. E2E 測試資料

- **決定**：新增 `tests/fixtures/data/travel.yml`：`TW`（3 座城市）、`JP`（2 座，有一個 IG 連結）、`HK`（1 座）、`MO`（1 座）。
  - 009-AC2：「去過 3 個國家／地區、7 座城市」。
  - 009-AC3：只有亞洲；洲排序的完整例子（亞洲 3、北美 1、歐洲 1）用 `/__e2e/travel/multi` 測試頁以 E2E 測，`groupByContinent` 另有 Vitest 測邊界情況。
  - 009-AC5：比照 002-AC5，讀 fixture 算出 N、M，斷言建置輸出的 HTML 與資料一致。
  - 009-AC4：日本有連結、香港沒有。
- **理由**：同 002 R8，一次建置涵蓋所有情境；排序規則用單元測試比造多份 fixture 簡單。

## R9. 目前資料的兩個疑點（不改規格，提醒 Hannah）

- `data/travel.yml` 有一筆 `code: MK`、城市是澳門。`MK` 是北馬其頓，澳門應該是 `MO`。這筆在地圖上會塗成北馬其頓，洲別也會被歸到歐洲。
- 越南峴港的英文是 `Da`，應該是 `Da Nang`。
- 兩處都是資料內容，由 Hannah 確認後修改。

## R10. SEO 與「最後更新」

- **決定**：
  - `<title>`：`旅行足跡 · Hannah Wang`／`Travel · Hannah Wang`；description 放在 locales（`travel.description`）。
  - `contentSources`：`data/travel.yml`。
  - LHCI 加 `/travel`、`/en/travel`；a11y 測試加同兩頁。
