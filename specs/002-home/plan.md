# Implementation Plan: 002 首頁

**Branch**: `002-home` | **Date**: 2026-12-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-home/spec.md`

## Summary

把 001 的暫時首頁換成正式首頁：自我介紹（大頭照 + IG 限動式漸層框 + 狀態泡泡輪播）、最新文章 3 篇、6 張服務卡片（mailto／Google 表單）、旅行足跡縮圖與國家數。（原本的結尾邀請已於 2026-12-15 移除，見 research R7。）

技術做法：`data/*.yml` 由新的本地模組在建置時驗證並打包（同 001 的 Profile）；文章先定義 `blog_zh`／`blog_en` 兩個 Nuxt Content collection 供首頁查詢（004 擴充）；旅行地圖在建置時用 d3-geo 產生深淺兩張靜態 SVG，瀏覽器端零 JS；狀態泡泡是首頁唯一有狀態的 client 元件。首頁 JS 預算在 001 已用掉 98%，所以第一步是把手機選單與語系切換改成延遲 hydration。研究細節見 [research.md](research.md)。

## Technical Context

**Language/Version**: TypeScript 5（strict），Node 24，pnpm 12（同 001）

**Primary Dependencies**: 沿用 001：Nuxt 4.7、@nuxt/content 3.17（002 開始定義 collections）、@nuxtjs/i18n 10.8、reka-ui 2.12（002 不新增 Reka 元件）、Tailwind CSS 4.3。新增建置時專用的 devDependencies：d3-geo 3.1、topojson-client 3.1、world-atlas 2.0、i18n-iso-countries 7.14（research R10）

**Storage**: 無後端。建置時讀 `data/profile.yml`、`now.yml`、`services.yml`、`travel.yml`、`tags.yml` 與 `content/{zh,en}/blog/*.md`

**Testing**: Vitest（`pickNowItems`、`countVisited`、資料驗證、mailto）；Playwright（002-AC1～AC13，`E2E_FIXTURES=1` 建置 + `/__e2e/home/*` 測試頁，`page.clock`、`emulateMedia`）；axe；Lighthouse CI（加 `/` 的 JS 預算監控）

**Target Platform**: 靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**Project Type**: 靜態網站（單一 Nuxt 專案，無後端）

**Performance Goals**: Lighthouse 手機四項 ≥ 95；LCP ≤ 2.5 s（大頭照或 H1，`fetchpriority="high"`）；CLS ≤ 0.1（泡泡換字不推動其他元素）；首頁 JS ≤ 150 KB gzip

**Constraints**: 375 × 667 px 第一個畫面放下自我介紹全部內容（002-AC1，research R6 的高度預算）；只用 tokens；文案全在 `locales/`；新增內容不改元件；首頁不載入 d3

**Scale/Scope**: 1 個頁面（中英兩版）、元件約 7 個（HomeIntro、StatusBubble、LatestPosts、PostListItem、ServiceCard、ServicesSection、TravelPreview）、2 個本地模組（site-data、travel-map）+ 1 個測試模組、13 條驗收標準

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 檢查 | 結果 |
|---|---|---|
| I. 規格優先 | spec 已 clarify（5 題）。plan 發現的 3 個細節已於 2026-12-15 由 Hannah 決定：泡泡維持 hover／focus 暫停（R3）、旅行 N = 0 隱藏區塊（R5，已補 FR-15）；結尾邀請後來整個移除（R7） | ✅ |
| II. 無障礙 | 單一 H1、區塊 `aria-labelledby`；泡泡 `aria-live="polite"`、emoji `aria-hidden`、hover／focus 暫停、`prefers-reduced-motion`；卡片整張連結、新分頁有提示文字；地圖有 `alt`；平滑捲動只在無減少動態偏好時開啟；axe 掃描深淺兩色 | ⚠️ 通過，WCAG 2.2.2 風險已由 Hannah 接受（R3） |
| III. 效能 | 地圖建置時產生、延遲載入，首頁不載入 d3（符合「重量級模組只在需要時載入」）；大頭照 AVIF／WebP；先處理 JS 預算再做內容（R8）；LHCI 量 `/`、`/en` | ✅（預算需實測） |
| IV. 設計系統 | 漸層框、卡片、泡泡只用 tokens；地圖顏色在建置時從 `tokens.css` 讀，不寫死 | ✅ |
| V. 測試 | 002-AC1～AC13 每條一個 Playwright 測試；衝突的資料情境用測試專用頁面（R9）；純函式用 Vitest | ✅ |
| VI. 內容與程式分離 | 介紹、近況、服務、旅行、標籤都在 `data/`；文章在 `content/`；改 `now.yml` 不改元件（002-AC5）；文案在 `locales/` | ✅ |
| VII. 隱私 | 事件屬性只有 `source`、`topic`；008 前不送資料；Google 表單只是外部連結 | ✅ |
| VIII. 簡單優先 | 不用輪播套件、圖示套件、`@nuxt/image`；地圖不在 client 繪製 | ✅ |
| 技術基準 | 全部照憲章第 3 節；d3-geo + world-atlas 是已列的地圖選擇，002 只在建置時使用 | ✅ |

**Post-design 重新檢查**：data-model 與 contracts 沒有引入後端、Cookie 或新的瀏覽器端依賴。新增的 4 個套件都是建置時專用。`/__e2e/` 測試頁只在 `E2E_FIXTURES=1` 時產生，quickstart §2 驗證正式建置沒有。結果同上：通過。

## Project Structure

### Documentation (this feature)

```text
specs/002-home/
├── spec.md
├── plan.md              # 本文件
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1：首頁區塊、泡泡、卡片、事件、共用函式
└── tasks.md             # Phase 2（/speckit-tasks 產生）
```

### Source Code (repository root)

```text
app/
├── pages/index.vue                 # 取代暫時頁；definePageMeta contentSources；組合各區塊
├── components/
│   ├── HomeIntro.vue               # 大頭照 + 漸層框 + 泡泡 + H1 + 連結
│   ├── StatusBubble.vue            # 輪播、暫停、減少動態、aria-live
│   ├── LatestPosts.vue             # 0 篇不輸出
│   ├── PostListItem.vue            # 004、003 共用；外部文章標示
│   ├── ServiceCard.vue             # 003 共用
│   ├── TravelPreview.vue           # N、地圖 <img> ×2；N = 0 不輸出
│   ├── MobileMenu.vue              # 改：延遲 hydration（R8）
│   └── LocaleSwitcher.vue          # 改：延遲 hydration（R8）
├── composables/
│   ├── useNow.ts、useServices.ts、useTravel.ts
│   └── useAnalytics.ts             # 改：加 hannahtw:track CustomEvent（R9）
├── utils/
│   ├── now.ts                      # pickNowItems
│   └── travel.ts                   # countVisited、TRAVEL_LINK
└── e2e/HomeVariant.vue             # /__e2e/home/* 的頁面元件，只由 e2e-fixtures 模組註冊
modules/
├── site-data.ts                    # now、services、travel、tags 驗證 + #now #services #travel #tags
├── travel-map.ts                   # 建置時產生 travel-map-{dark,light}.svg
├── e2e-fixtures.ts                 # 只在 E2E_FIXTURES=1：/__e2e/home/* 頁面
└── profile-schema.ts               # 改：bio、avatar 不含副檔名
content.config.ts                   # blog_zh、blog_en（E2E 時 cwd 指向 tests/fixtures/content）
data/now.yml、services.yml、travel.yml、tags.yml、profile.yml
public/images/avatar.{avif,webp}
public/icons/services.svg
assets/css/base.css                 # 改：scroll-behavior（reduced-motion 條件）
locales/zh-TW.json、en.json         # home.* 文案
tests/
├── e2e/002-home.spec.ts
├── fixtures/data/now.yml
├── fixtures/content/{zh,en}/blog/*.md
└── unit/now.test.ts、travel.test.ts、siteData.test.ts、serviceCard.test.ts
playwright.config.ts                # 改：webServer 加 E2E_FIXTURES=1
.github/workflows/ci.yml            # 改：lhci 前先正式 generate
docs/tech-spec.md                   # 改：第 2 節目錄樹
specs/001-site-shell/data-model.md  # 改：Profile 加 bio、avatar 格式
```

**Structure Decision**: 延續 001 的單一 Nuxt 4 專案與 `app/` 目錄。資料驗證沿用「本地模組 + 虛擬模組」模式；跨功能共用的邏輯（`pickNowItems`、`countVisited`）放 `app/utils/`，給 003、009 直接使用。

## 實作順序（給 /speckit-tasks）

1. **JS 預算**（R8）：MobileMenu、LocaleSwitcher 延遲 hydration，跑 LHCI 確認空出空間。
2. **資料層**：site-data 模組 + 驗證 + Vitest；profile 擴充；`pickNowItems`、`countVisited`。
3. **測試骨架**：fixtures、`E2E_FIXTURES`、`e2e-fixtures` 模組、`hannahtw:track`、CI 調整。
4. **區塊**（各自附 E2E）：自我介紹 + 泡泡 → 服務卡片 → 最新文章（collections）→ 旅行預覽（travel-map 模組）。
5. **收尾**：axe、LHCI、quickstart 手動檢查、更新 tech-spec 與 001 data-model。

## Complexity Tracking

沒有違反憲章的項目。下列是比最簡單做法多出的部分，理由如下：

| 項目 | 為什麼需要 | 更簡單的做法為什麼不行 |
|---|---|---|
| 建置時產生地圖 SVG（`modules/travel-map.ts`） | 新增旅行只改 yml（憲章 VI），首頁不載入 d3（憲章 III），顏色來自 tokens（憲章 IV） | 手動匯出圖片：每次旅行都要重畫；client 端 d3：違反 III |
| E2E 測試專用頁面（`modules/e2e-fixtures.ts`） | 憲章 V 要求每條 AC 都有 Playwright 測試，而 AC10、AC12 的資料情境和其他 AC 互相衝突 | 每個情境建置一次：CI 時間倍增 |
