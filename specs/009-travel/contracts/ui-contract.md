# 009 旅行足跡：UI Contract

`/travel` 與 `/en/travel` 輸出的 HTML 結構與元件介面。E2E 測試依這份文件。

## 1. 頁面結構

```html
<main>
  <h1>旅行足跡</h1>
  <!-- TravelFootprint（§2）開始 -->
  <p data-testid="travel-stats">去過 3 個國家／地區、7 座城市</p>
  <!-- 地圖（§3）：深淺兩張 <img>，依 data-theme 顯示一張 -->
  <section aria-labelledby="travel-list-title">
    <h2 id="travel-list-title" class="sr-only">國家與城市</h2>
    <!-- 依洲別的清單 -->
  </section>
  <!-- TravelFootprint 結束 -->
</main>
```

- 整頁只有一個 `<h1>`。清單的 `<h2>` 只給螢幕閱讀器（視覺上地圖就是標題的延伸）；文案鍵 `travel.listTitle`（國家與城市／Countries and cities）。
- head：`<title>` 是 `travel.title`（layout 加「· Hannah Wang」）；description 是 `travel.description`；`contentSources: ['data/travel.yml']`。
- 版面：單欄，最大寬度同其他頁（`max-w-5xl`）。

## 2. TravelFootprint（H1 下方的統計、地圖、清單）

```ts
props: { places: TravelPlace[] }   // 頁面傳 travel.yml；測試頁 /__e2e/travel/* 傳測試資料
```

- 統計：`<p data-testid="travel-stats">`，文字是 `t('travel.stats', { countries, cities })`，`countries`、`cities` 依數量取 `travel.countries`、`travel.cities` 的單複數（N = `countVisited`、M = `countCities`）。
- 地圖：見 §3。
- 清單：依 `groupByContinent` 與 `#travel-geo` 輸出，規格見下方「清單」。

## 3. 地圖（TravelFootprint 的一部分）

- 兩個 `<img width height loading="eager">`：`/images/travel-map-dark.svg`、`/images/travel-map-light.svg`，`alt` 相同（`travel.mapAlt`），依 `<html data-theme>` 只顯示一張，隱藏的那張以 `display: none` 排除於無障礙樹。
- 圖片在建置時由 `modules/travel-map.ts` 依 `data/travel.yml` 與 tokens 產生，不可手動修改。
- 外框：`rounded-lg border border-border bg-surface p-4`。

## 4. 清單（TravelFootprint 的一部分）

```html
<div>
  <section aria-labelledby="continent-asia">
    <h3 id="continent-asia">亞洲</h3>
    <ul>
      <li data-code="TW">
        <span>台灣</span> <span data-testid="home-badge">家</span>
        <span>台北、台中、高雄</span>
      </li>
      <li data-code="JP">
        <span>日本</span> <span>東京、大阪</span>
        <a href="https://instagram.com/…" target="_blank" rel="noopener">IG<span class="sr-only">（在新分頁開啟）</span></a>
      </li>
    </ul>
  </section>
</div>
```

| 項目 | 規格 |
|---|---|
| 洲 | `<section aria-labelledby="continent-<id>">` + `<h3>`，順序依 `groupByContinent` |
| 國家 | `<li data-code>`；國名是 `#travel-geo` 的 `name`，依目前語系 |
| 家 | 台灣國名後面加文字「家」（`travel.home`），不只靠顏色（憲章 II） |
| 城市 | 依 `cities` 順序，中文以「、」、英文以 `, ` 連接；只有一座城市且和目前語系的國名相同時不輸出城市（`visibleCities`，FR-3） |
| 連結 | `links` 每個一個 `ExternalLink`，加底線（文字中的連結，axe `link-in-text-block`）；沒有 `links` 時不輸出 |
| 空狀態 | `places` 為空時，整個列表換成 `<p data-testid="travel-empty">還沒有旅行紀錄</p>`（FR-7） |
| 版面 | 洲在桌機 2 欄、手機 1 欄 |

## 5. 導覽

- `NAV_LINKS` 最後加 `travel`；在 `/travel` 時 `aria-current="page"`（001 FR-4）。

## 6. 共用函式

| 名稱 | 簽名 |
|---|---|
| `countCities` | `(places: TravelPlace[]) => number` |
| `groupByContinent` | `(places: TravelPlace[], continentOf: (code: string) => Continent) => ContinentGroup[]` |
| `useTravel()` | 改：回傳 `{ places, geo, pick }`，`geo` 是 `#travel-geo` |

## 7. 測試專用頁面（只在 `E2E_FIXTURES=1` 的建置）

| 路徑 | 資料 | 用來測 |
|---|---|---|
| `/__e2e/travel/empty` | 空陣列 | FR-7（0 個國家、0 座城市、還沒有旅行紀錄） |
| `/__e2e/travel/multi` | `TW`、`JP`、`TH`、`VN`（亞洲）、`US`（北美）、`FR`（歐洲） | 009-AC3 洲排序（亞洲 → 歐洲 → 北美洲） |
