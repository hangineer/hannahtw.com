# Implementation Plan: 009 旅行足跡

**Branch**: `009-travel` | **Date**: 2026-12-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/009-travel/spec.md`

## Summary

新增 `/travel`（英文 `/en/travel`）旅行足跡頁，導覽列最後加「旅行足跡」。頁面由上而下：
1. H1「旅行足跡」與「去過 N 個國家／地區、M 座城市」
2. 世界地圖（建置時產生的深淺兩張 SVG，沒有互動）
3. 依洲別分組的國家與城市清單（台灣標「家」，有連結的國家附外部連結）

技術做法：
- **國名與洲別在建置時決定**：site-data 模組用 Node 內建的 `Intl.DisplayNames` 加覆寫表產生國名，用內建的「代碼 → 洲」對照表檢查洲別，結果放進新的虛擬模組 `#travel-geo`。瀏覽器不用再算，不會因為瀏覽器版本不同而顯示不同國名（R2、R3）。
- **分組與排序是純函式**（`groupByContinent`），用 Vitest 測洲的排序規則（R4）。
- **地圖沿用 travel-map 模組**，只是在旅行足跡頁用大圖、不延遲載入（R5）。
- **E2E 改用測試專用的 travel.yml**，資料剛好對上 009-AC2、AC4（R8）。

## Technical Context

**Language/Version**: TypeScript 5（strict），Node 24，pnpm 12（同 001～003）

**Primary Dependencies**: 沿用：Nuxt 4.7、@nuxtjs/i18n 10.8、Tailwind CSS 4.3、yaml 2.9、d3-geo／world-atlas（只在建置時用）。國名改用內建 `Intl.DisplayNames`，**不新增套件**。

**Storage**: 無後端。建置時讀 `data/travel.yml`。

**Testing**: Vitest 測 `countCities`、`groupByContinent`、國名覆寫、洲別對照與 site-data 的檢查。Playwright 測 009-AC1～AC5、AC7、FR-2、FR-5、FR-8，用 `E2E_FIXTURES=1`、`tests/fixtures/data/travel.yml` 與 `/__e2e/travel/empty`。另外跑 axe（深淺兩色）與 Lighthouse CI（`/travel`、`/en/travel`）。009-AC5 由 quickstart 手動驗證。

**Target Platform**: 靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**Project Type**: 靜態網站（單一 Nuxt 專案，無後端）

**Performance Goals**: Lighthouse 手機四項 ≥ 95；LCP ≤ 2.5 s；CLS ≤ 0.1；JS ≤ 153,600 bytes（LHCI 斷言）。

**Constraints**:
- 瀏覽器端不載入 d3（地圖沒有互動）。
- 國名不可出現簡體或「中国台湾省」這類名稱。
- 新增國家只改 `travel.yml`；代碼不在洲別對照表時建置失敗。

**Scale/Scope**: 1 個頁面（中英兩版）、3 個新元件、1 個新虛擬模組、導覽多 1 個連結、6 條驗收標準

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 檢查 | 結果 |
|---|---|---|
| I. 規格優先 | spec 已 clarify（2 題：國名、洲別），沒有待確認事項。001、002、PRD 已同步 | ✅ |
| II. 無障礙 | 單一 H1；清單就是文字版地圖（FR-3a）；地圖有替代文字；外部連結有「在新分頁開啟」提示；台灣的「家」是文字不是只靠顏色；axe 掃描深淺兩色 | ✅ |
| III. 效能 | 地圖是建置時的靜態 SVG，不載入 d3；國名在建置時算好；沒有 client 端互動 | ✅ |
| IV. 設計系統 | 只用 tokens；地圖顏色沿用 travel-map 從 tokens 讀色 | ✅ |
| V. 測試 | 009-AC1～AC5、AC7 各有 Playwright 測試；AC8（建置失敗）用 Vitest 加 quickstart 改壞資料驗證 | ✅ |
| VI. 內容與程式分離 | 足跡只在 `travel.yml`；洲別與國名覆寫是規格常數（同導覽連結），放在模組裡；文案在 `locales/` | ✅ |
| VII. 隱私 | 不新增事件；外部連結不帶追蹤參數 | ✅ |
| VIII. 簡單優先 | 不新增套件；地圖沿用現有模組；洲別對照表只收錄需要的代碼，缺少時建置失敗提醒補上 | ✅ |
| 技術基準 | 全部在憲章第 3 節範圍內 | ✅ |

**Post-design 重新檢查**：data-model 與 contracts 沒有引入後端、Cookie、新套件或瀏覽器端的重量級模組。`#travel-geo` 只在建置時產生。`/__e2e/travel/*` 只在 `E2E_FIXTURES=1` 時存在。結果同上：通過。

## Project Structure

### Documentation (this feature)

```text
specs/009-travel/
├── spec.md
├── plan.md              # 本文件
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1
└── tasks.md             # Phase 2（/speckit-tasks 產生）
```

### Source Code (repository root)

```text
app/
├── pages/travel.vue                # 新：旅行足跡頁
├── components/
│   └── TravelFootprint.vue         # 新：H1 下方的統計、地圖、依洲別的清單
├── composables/useTravel.ts        # 改：加國名與洲別（#travel-geo）
├── utils/
│   ├── travel.ts                   # 改：加 countCities、groupByContinent
│   └── navState.ts                 # 改：NAV_LINKS 加 travel
└── e2e/TravelVariant.vue           # 新：/__e2e/travel/empty
modules/
├── travel-geo.ts                   # 新：國名覆寫表、代碼 → 洲對照表、countryNames()
├── site-data.ts                    # 改：travel 加 fixture、洲別檢查、輸出 #travel-geo
├── travel-map.ts                   # 改：E2E 時讀 fixture
└── e2e-fixtures.ts                 # 改：加 travel variants
locales/zh-TW.json、en.json         # 改：nav.travel、travel.*（標題、統計、洲名、家、空狀態）
data/travel.yml                     # 不改結構（R9 提醒的兩個資料錯誤由 Hannah 決定）
tests/
├── e2e/009-travel.spec.ts          # 新
├── e2e/001-site-shell.spec.ts      # 改：001-AC1 五個連結
├── e2e/002-home.spec.ts            # 改：國家數是連到 /travel 的連結；改讀 fixture
├── e2e/a11y.spec.ts                # 改：加 /travel、/en/travel
├── fixtures/data/travel.yml        # 新
└── unit/travel.test.ts、travelGeo.test.ts、siteData.test.ts、navState.test.ts
lighthouserc.json                   # 改：加 /travel、/en/travel
docs/tech-spec.md                   # 改：第 2 節目錄樹
```

**Structure Decision**: 延續單一 Nuxt 4 專案：資料走 site-data 模組與虛擬模組；建置時才需要的對照表放在 `modules/`；可測的純函式放在 `app/utils/`。

## 實作順序（給 /speckit-tasks）

1. **資料層**：`modules/travel-geo.ts`、site-data 的洲別檢查與 `#travel-geo`、travel fixture、`countCities`、`groupByContinent` 與 Vitest。
2. **導覽**：NAV_LINKS、文案、001-AC1 測試。
3. **頁面**：TravelFootprint（含地圖） → `travel.vue` → 009 E2E。
4. **收尾**：axe、LHCI、quickstart、tech-spec。

## Complexity Tracking

沒有違反憲章的項目。下列是比最簡單做法多出的部分：

| 項目 | 為什麼需要 | 更簡單的做法為什麼不行 |
|---|---|---|
| 國名在建置時算好，放進 `#travel-geo`（R2） | 每個訪客看到的國名都一樣，也不會發生 hydration 不一致 | 在瀏覽器用 `Intl.DisplayNames`：不同瀏覽器的國名資料可能不同，預先產生的 HTML 和瀏覽器算的結果會對不上 |
