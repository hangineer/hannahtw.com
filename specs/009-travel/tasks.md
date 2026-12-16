---

description: "Task list for 009 旅行足跡"
---

# Tasks: 009 旅行足跡

**Input**: Design documents from `specs/009-travel/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**Tests**: 需要。
- 憲章 V 規定每條驗收標準都要有同名的 Playwright 測試，SDD-README 規定先寫測試再寫程式。
- 測試任務放在各故事的實作任務之前，先確認會失敗。
- spec 沒有 AC 的功能需求（FR-2 地圖、FR-5 不顯示年份、FR-7 空狀態）也要寫測試；E2E 名稱用 `009-FRn`。

**Organization**: spec 有 2 個故事。第一個故事拆成「看到足跡」與「從導覽找到這頁」兩段，可以分別完成、分別測試。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 旅行足跡頁：統計、地圖、依洲別的清單、外部連結、空狀態 | 故事 1；FR-1～FR-5、FR-7、FR-7a、FR-8；009-AC2、AC3、AC4、AC7 |
| US2 | 入口：導覽列「旅行足跡」 | 故事 1；009-AC1 |
| US3 | 只改 `travel.yml` 就能更新；資料錯誤時建置失敗 | 故事 2；FR-3a、FR-6；009-AC8；009-AC5（E2E 在 T011，手動補充在 T027） |

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可平行（不同檔案、不依賴未完成的任務）
- **[Story]**: 所屬使用者故事

---

## Phase 1: Setup

**Purpose**: 測試資料與文案，後面每個故事都會用到

- [X] T001 [P] 新增 `tests/fixtures/data/travel.yml`：`TW`（台北、台中、高雄）、`JP`（東京、大阪；一個 IG 連結）、`HK`（香港）、`MO`（澳門），格式依 data-model.md `TravelPlace.code`、`TravelPlace.cities`、`TravelPlace.links`（research R8）
- [X] T002 [P] 在 `locales/zh-TW.json`、`locales/en.json` 加入 `nav.travel`、`travel.title`、`travel.description`、`travel.stats`、`travel.listTitle`、`travel.home`、`travel.empty`、`travel.continent.{asia,europe,north-america,south-america,oceania,africa}`，文字依 data-model.md「介面文案」；英文 `travel.stats` 用 vue-i18n 複數形式處理 1 country／1 city

---

## Phase 2: Foundational（阻擋所有故事）

**Purpose**: 國名、洲別、統計、分組；E2E 測試資料接上

**⚠️ CRITICAL**: 完成前不能開始任何故事

### 測試（先寫、先失敗）

- [X] T003 [P] 新增 `tests/unit/travelGeo.test.ts`：`countryName('HK')` 是 香港／Hong Kong、`MO` 是 澳門／Macau、`TW` 是 台灣／Taiwan、`TH` 是 泰國（不是簡體）；`CONTINENT` 收錄目前 `data/travel.yml` 與 fixture 的所有代碼
- [X] T004 [P] 在既有的 `tests/unit/travel.test.ts`（002 的 `countVisited` 測試）加測 `countCities`（含 TW）與 `groupByContinent`：亞洲 3、北美 1、歐洲 1 → 亞洲、歐洲、北美；數量相同依固定順序；TW 在亞洲第一個；只有 TW 時輸出亞洲；沒有 TW 時不出現「家」（FR-7a）；空陣列輸出 `[]`；洲內維持檔案順序（data-model.md「分組」）

### 實作

- [X] T005 新增 `modules/travel-geo.ts`：`Continent` 型別與固定順序 `CONTINENT_ORDER`、`NAME_OVERRIDES`（HK、MO）、`CONTINENT` 對照表（目前 travel.yml、fixture 與常見目的地；土耳其 → asia、俄羅斯 → europe 並註明）、`countryName(code)` 用 `Intl.DisplayNames(['zh-TW'|'en'], { type: 'region' })` 加覆寫（data-model.md `TravelGeo.name`、`TravelGeo.continent`；research R2、R3）
- [X] T006 [P] 在 `app/utils/travel.ts` 加 `countCities(places)` 與 `groupByContinent(places, continentOf)`，回傳 `ContinentGroup[]`（data-model.md「統計」「分組」；research R4）
- [X] T007 在 `modules/site-data.ts`：travel 來源加 `fixture: "tests/fixtures/data/travel.yml"`；另外輸出虛擬模組 `#travel-geo`（只含 travel.yml 出現的代碼，型別 `Record<string, { name: Localized; continent: Continent }>`，並加型別宣告）
- [X] T008 在 `modules/travel-map.ts`：`E2E_FIXTURES=1` 時改讀 `tests/fixtures/data/travel.yml` 產生地圖（research R5），讓地圖與清單用同一份資料
- [X] T009 改 `app/composables/useTravel.ts`：回傳 `{ places, geo, pick }`，`geo` 來自 `#travel-geo`（ui-contract §6）
- [X] T010 跑 `pnpm test:unit`：T003、T004 通過；`pnpm lint && pnpm typecheck` 為 0

**Checkpoint**: 資料層完成，可以開始各故事

---

## Phase 3: US1 旅行足跡頁（P1）🎯 MVP

**Goal**: `/travel`、`/en/travel` 顯示統計、地圖、依洲別清單；台灣標「家」；有連結的國家附外部連結；沒有資料時顯示空狀態

**Independent Test**: 用 E2E 建置直接開 `/travel`（還不用經過導覽），009-AC2～AC4 與 009-FR7 通過

### 測試（先寫、先失敗）

- [X] T011 [US1] 新增 `tests/e2e/009-travel.spec.ts`，用 `gotoHydrated`：
  - `009-AC2`：`travel-stats` 是「去過 3 個國家／地區、7 座城市」
  - `009-AC3`：`/travel` 只有亞洲一個洲；台灣是第一個 `li` 且有 `home-badge`「家」；香港顯示「香港」；`/en/travel` 顯示「Hong Kong」「Taiwan」「Asia」與英文城市；整頁沒有「中国」「台湾省」「Province of China」
  - `009-AC3`（洲排序）：`/__e2e/travel/multi`（亞洲 3、北美 1、歐洲 1）的洲 `h3` 依序是 亞洲、歐洲、北美洲
  - `009-AC4`：`li[data-code=JP]` 有 `target=_blank`、`rel` 含 `noopener` 的連結與 sr-only 新分頁提示；`li[data-code=HK]` 沒有連結
  - `009-AC5`：讀 `tests/fixtures/data/travel.yml`，用 `countVisited`、`countCities` 算出 N、M，斷言建置輸出的 `/travel` HTML（`page.request.get`，不執行 JS）中的統計與 N、M 一致，且每個代碼都有對應的 `li[data-code]`，證明內容來自資料檔（比照 002-AC5）
  - `009-FR5`：清單文字沒有四位數年份（`/\b(19|20)\d{2}\b/`）
  - `009-FR2`：深淺兩張地圖 `img` 依主題只顯示一張，有替代文字
  - `009-AC7`（FR-7）：`/__e2e/travel/empty` 顯示「去過 0 個國家／地區、0 座城市」與 `travel-empty`「還沒有旅行紀錄」
  - 結構：整頁只有一個 `h1`「旅行足跡」；`<title>` 是「旅行足跡 · Hannah Wang」（FR-8）

### 實作

- [X] T013 [US1] 新增 `app/components/TravelFootprint.vue`（ui-contract §2）：統計（`countVisited`、`countCities` 與 `travel.stats` 的單複數）、地圖（深淺兩張 `<img loading="eager">`，依 `data-theme` 顯示一張，`alt` 用 `travel.mapAlt`）、清單（T014）
- [X] T014 [US1] TravelFootprint 的清單部分：用 `groupByContinent` 與 `geo`；洲 `<section aria-labelledby="continent-<id>">` + `<h3>`；國家 `<li data-code>`；台灣加 `home-badge`；城市以「、」／`, ` 連接；`links` 用 `ExternalLink` 加底線與 `common.newTab` sr-only；空陣列時輸出 `travel-empty`；桌機 2 欄、手機 1 欄（ui-contract §4）
- [X] T015 [US1] 新增 `app/pages/travel.vue`：依 ui-contract §1 組合（`h1#travel-page-title`、`<TravelFootprint :places>`）；`useSeoMeta` 用 `travel.title`、`travel.description`；`contentSources: ['data/travel.yml']`
- [X] T016 [P] [US1] 新增 `app/e2e/TravelVariant.vue`：`empty` 變體傳空陣列；`multi` 變體傳 `TW`、`JP`、`TH`、`VN`、`US`、`FR`（亞洲 3、北美 1、歐洲 1，各一座城市）給 TravelFootprint；並在 `modules/e2e-fixtures.ts` 註冊 `travel: ['empty', 'multi']`
- [X] T017 [US1] 跑 `scratchpad/e2e-alt.sh tests/e2e/009-travel.spec.ts`，US1 測試全部通過

**Checkpoint**: 旅行足跡頁可以獨立使用

---

## Phase 4: US2 入口：導覽列（P1）

**Goal**: 導覽列最後一個是「旅行足跡」，連到 `/travel`

**Independent Test**: 009-AC1 通過；001、002 E2E 改完後全部通過

### 測試（先寫、先失敗）

- [X] T018 [P] [US2] 在 `tests/e2e/009-travel.spec.ts` 加 `009-AC1`（桌機導覽最後一個連結「旅行足跡」→ `/travel`；在 `/travel` 時 `aria-current="page"`；手機選單也有）
- [X] T019 [P] [US2] 更新 `tests/e2e/001-site-shell.spec.ts` 001-AC1：五個連結 `["關於我", "文章", "作品", "經歷", "旅行足跡"]`，測試名稱改成「五個連結」；001-AC2 手機選單同樣是五個
- [X] T020 [P] [US2] 更新 `tests/e2e/002-home.spec.ts` 頁面結構：首頁只有自我介紹、最新文章、服務三個區塊，沒有地圖圖片
- [X] T021 [P] [US2] 更新 `tests/unit/useNavState.test.ts`：`NAV_LINKS` 有五個、最後是 travel；`/travel`、`/en/travel` 的狀態是 `page`

### 實作

- [X] T022 [US2] 在 `app/utils/navState.ts`：`NavKey` 加 `"travel"`，`NAV_LINKS` 最後加 `{ key: "travel", path: "/travel", labelKey: "nav.travel" }`
- [X] T023 [US2] 首頁不放旅行區塊：刪除 `app/components/TravelPreview.vue`、`app/utils/travel.ts` 的 `TRAVEL_LINK`、`home.travel.*` 文案，`app/pages/index.vue` 拿掉 `<TravelPreview />` 與 `data/travel.yml`
- [X] T024 [US2] 跑 001、002、009 的 E2E，全部通過

**Checkpoint**: 訪客能從任何頁面找到旅行足跡

---

## Phase 5: US3 只改資料就能更新（P2）

**Goal**: 新增國家只改 `travel.yml`；代碼不在洲別對照表時建置失敗並指出位置

**Independent Test**: 單元測試與 quickstart §1 的改壞檢查

### 測試（先寫、先失敗）

- [X] T025 [P] [US3] `009-AC8`：在 `tests/unit/siteData.test.ts` 加（測試名稱標 `009-AC8`）：`validateTravel` 遇到 ISO 合法但不在 `CONTINENT` 的代碼（例如 `AQ`）回傳錯誤，訊息含 `[索引].code`、代碼與 `modules/travel-geo.ts`（data-model.md `TravelPlace.code`）；空陣列不報錯

### 實作

- [X] T026 [US3] 在 `modules/site-data.ts` 的 `validateTravel` 加洲別檢查，訊息依 research R3（data-model.md `TravelPlace.code`）；`TravelPlace.cities`、`TravelPlace.links` 沿用 002 既有的驗證，不改
- [X] T027 [US3] 依 quickstart §1 改壞資料兩次（`ZZ`、`AQ`），用 `pnpm exec nuxt prepare` 確認建置失敗且訊息正確，測完還原；依 quickstart §4 手動補充驗證 009-AC5（加 `KR` 後統計、地圖、清單都更新；自動測試見 T011），測完還原

**Checkpoint**: 所有故事完成

---

## Phase 6: Polish & Cross-Cutting

- [X] T028 [P] 在 `tests/e2e/a11y.spec.ts` 加 `/travel`、`/en/travel`（深淺兩色）
- [X] T029 [P] 在 `lighthouserc.json` 加 `/travel`、`/en/travel`
- [X] T030 [P] 更新 `docs/tech-spec.md` 第 2 節目錄樹：`pages/travel.vue`、TravelFootprint、`modules/travel-geo.ts`、`tests/fixtures/data/travel.yml`
- [X] T031 全部檢查：`pnpm lint`、`pnpm typecheck`、`pnpm test:unit`、完整 E2E
- [X] T032 正式建置：`pnpm generate` 後跑 quickstart §2 的檢查（兩頁存在、一個 h1、沒有簡體國名、沒有 `__e2e`），再跑 `pnpm lhci`（四項 ≥ 95、JS ≤ 153,600 bytes）
- [X] T033 截圖檢查 375、768、1280，深淺兩色；鍵盤 Tab 順序（導覽 → 外部連結）；結果記在 `specs/009-travel/quickstart.md` 末尾

---

## Dependencies & Execution Order

- **Phase 1** → **Phase 2** → US1、US2、US3 → **Phase 6**
- **US1** 需要 Phase 2。
- **US2** 需要 Phase 2。
- **US3** 只需要 T005；可以和 US1、US2 平行。
- 同一檔的任務依序：`app/utils/travel.ts`（T006 → T023）、`modules/site-data.ts`（T007 → T026）、`tests/e2e/009-travel.spec.ts`（T011 → T018）。

### 平行範例

```text
Phase 1：T001、T002 同時
Phase 2：T003、T004 同時；接著 T005 → T006（可與 T007、T008 平行）
US1：T013 → T014；T016 同時 → T015 → T017
US2：T018～T021 同時 → T022、T023 → T024
```

## Implementation Strategy

1. **MVP**：Phase 1、2 加上 US1。旅行足跡頁可以直接開啟。
2. **加上 US2**：導覽入口。完成後才算達到 PRD 的上線條件（導覽有五個連結）。
3. **加上 US3**：資料檢查。
4. **Phase 6**：無障礙、效能、文件。
5. 不 commit，由 Hannah 自己處理。

## Phase 7: Convergence

- [ ] T034 Update `specs/009-travel/plan.md` (Summary, Project Structure, implementation order), `research.md` R2, and `data-model.md` (TravelGeo, Continent) so they match the implementation: `#travel-geo` is emitted by the Nuxt module `modules/travel-geo.ts`, not by site-data; `Continent` and `CONTINENT_ORDER` live in `app/utils/travel.ts` so the browser bundle can import them, and travel-geo re-exports them; in the E2E build `#travel-geo` also includes the codes from `tests/fixtures/data/travel-multi.yml`. Per plan: 國名與洲別在建置時決定 (contradicts)
- [X] T035 城市國家不重複顯示（FR-3）：`app/utils/travel.ts` 加 `visibleCities`，只有一座城市且和國名相同時回傳空陣列；`TravelFootprint.vue` 改用它，沒有城市時不輸出城市的 `span`；Vitest 測 `visibleCities`；`tests/e2e/009-travel.spec.ts` 加 `009-FR3`（`/travel` 的香港只顯示「香港」，`/en/travel` 只顯示「Hong Kong」）
