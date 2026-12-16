# 009 旅行足跡：Data Model

所有資料在建置時讀取，沒有後端。`Localized = { zh: string, en: string }`（同 002）。

**驗證**：不符合規則就建置失敗，訊息包含檔案路徑、索引與欄位（由 `modules/site-data.ts` 負責）。

## TravelPlace（`data/travel.yml`，沿用 002，不改結構）

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `code` | string | ✔ | ISO 3166-1 alpha-2 大寫，不可重複（002 既有）。**新增**：必須在洲別對照表 `CONTINENT` 裡（FR-3a） |
| `cities` | Localized[] | ✔ | 至少 1 個（002 既有） |
| `links` | `{ label: Localized, url: string }[]` | | `url` 為 `https://` 開頭（002 既有） |

- 檔案可以是空陣列（FR-7）。
- `TW` 是「家」：不計入 N，計入 M（FR-1）。

## TravelGeo（虛擬模組 `#travel-geo`，建置時產生）

site-data 模組依 `travel.yml` 產生，只包含檔案裡出現的代碼：

```ts
type TravelGeo = Record<string, { name: Localized; continent: Continent }>
```

| 欄位 | 來源 |
|---|---|
| `name.zh` | `NAME_OVERRIDES[code]?.zh` ?? `new Intl.DisplayNames(['zh-TW'], { type: 'region' }).of(code)` |
| `name.en` | `NAME_OVERRIDES[code]?.en` ?? `new Intl.DisplayNames(['en'], { type: 'region' }).of(code)` |
| `continent` | `CONTINENT[code]` |

## 規格常數（`modules/travel-geo.ts`）

### Continent

`'asia' | 'europe' | 'north-america' | 'south-america' | 'oceania' | 'africa'`

- **固定順序**（排序相同時使用）：亞洲、歐洲、北美、南美、大洋洲、非洲。
- **名稱**：locales 的 `travel.continent.<id>`：

| id | 中文 | 英文 |
|---|---|---|
| `asia` | 亞洲 | Asia |
| `europe` | 歐洲 | Europe |
| `north-america` | 北美洲 | North America |
| `south-america` | 南美洲 | South America |
| `oceania` | 大洋洲 | Oceania |
| `africa` | 非洲 | Africa |

### NAME_OVERRIDES

| 代碼 | 中文 | 英文 |
|---|---|---|
| `HK` | 香港 | Hong Kong |
| `MO` | 澳門 | Macau |

之後有其他不順的國名，直接加在這張表。

### CONTINENT

`Record<string, Continent>`，收錄目前 `travel.yml` 的代碼與常見旅遊目的地（research R3）。跨洲國家依表內註明（土耳其 → 亞洲、俄羅斯 → 歐洲）。

## 衍生資料（`app/utils/travel.ts`）

### 統計（FR-1）

| 值 | 函式 | 規則 |
|---|---|---|
| N | `countVisited(places)`（002 既有） | 不同代碼數，不含 `TW` |
| M | `countCities(places)` | 所有地點 `cities` 數加總，含 `TW` |

### 分組（FR-3a，`groupByContinent`）

```ts
type ContinentGroup = { continent: Continent; places: TravelPlace[] }
groupByContinent(places, continentOf: (code) => Continent): ContinentGroup[]
```

1. 依 `continentOf(code)` 分組；洲內維持檔案順序。
2. `TW` 移到亞洲第一個。
3. 洲依「不含 `TW` 的國家數」由多到少；相同時依固定順序。
4. 沒有任何地點的洲不輸出。

例子（009-AC3）：亞洲 3 國、北美 1 國、歐洲 1 國 → 亞洲、歐洲、北美。

## 介面文案（locales）

| 鍵 | 中文 | 英文 |
|---|---|---|
| `nav.travel` | 旅行足跡 | Travel |
| `travel.title` | 旅行足跡 | Travel |
| `travel.description` | Hannah 去過的國家與城市。 | Countries and cities Hannah has visited. |
| `travel.stats` | 去過 {countries}、{cities} | Visited {countries} and {cities} |
| `travel.countries` | {n} 個國家／地區 | `{n} countries/regions \| {n} country/region \| {n} countries/regions`（vue-i18n 複數：0、1、其他） |
| `travel.cities` | {n} 座城市 | `{n} cities \| {n} city \| {n} cities` |
| `travel.listTitle` | 國家與城市 | Countries and cities |
| `travel.home` | 家 | Home |
| `travel.empty` | 還沒有旅行紀錄 | No trips yet |
| `travel.continent.*` | 見上表 | 見上表 |
| `travel.mapAlt` | 世界地圖，標示我去過的國家與地區 | World map highlighting the countries and regions I've visited |
