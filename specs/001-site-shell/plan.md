# Implementation Plan: 001 全站框架（導覽列、頁尾聯絡區、深淺色、404）

**Branch**: `001-site-shell` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-site-shell/spec.md`

## Summary

建立每一頁共用的外框：導覽列（4 個主要連結、目前位置標示、語系與主題切換、手機版 Dialog 選單）、頁尾聯絡區（`#contact`、Email、社群連結、隱私權聲明、Cookie 設定、每頁內容的最後更新日期）、不閃爍的深淺色主題，以及回傳 404 狀態碼的自訂 404 頁。

001 是第一個實作的功能，所以也負責**專案骨架**：Nuxt 4 + TypeScript、Tailwind v4 + `tokens.css`、`@nuxtjs/i18n` 路由結構與語系 head（`<html lang>`、hreflang、canonical，見 R6a）、Reka UI、Playwright／Vitest／Lighthouse CI、Cloudflare Workers 部署設定。研究細節見 [research.md](research.md)。

## Technical Context

**Language/Version**: TypeScript 5（strict），Node 24，pnpm 12

**Primary Dependencies**: Nuxt 4.7、@nuxtjs/i18n 10.8、reka-ui 2.12、Tailwind CSS 4.3（`@tailwindcss/vite`）、@nuxt/fonts 1.2。@nuxt/content 3.17 在 001 先安裝，內容查詢從 002 開始使用

**Storage**: 無後端。建置時讀 `data/*.yml`、`content/`；瀏覽器只存 `localStorage` 的 `hannahtw:theme`（008 FR-7a 允許的必要設定）

**Testing**: Playwright 1.66 + @axe-core/playwright 4.14（E2E、無障礙），Vitest 5.1 + @nuxt/test-utils 4.5（單元），Lighthouse CI（@lhci/cli，含 JS 傳輸大小預算）

**Target Platform**: 靜態網站（`nuxt generate`），部署在 Cloudflare Workers 靜態資源；支援主流瀏覽器的近兩個版本

**Project Type**: 靜態網站（單一 Nuxt 專案，無後端）

**Performance Goals**: Lighthouse 手機模式效能／無障礙／最佳做法／SEO 皆 ≥ 95；LCP ≤ 2.5 s、CLS ≤ 0.1、INP ≤ 200 ms；首頁 JS ≤ 150 KB gzip（憲章 III）

**Constraints**: 主題切換不閃爍；同意 Cookie 前不寫入任何 Cookie；所有顏色字級只用 tokens；所有文案放 `locales/*.json`；CI 需要完整 Git 歷史（最後更新日期）

**Scale/Scope**: 外框元件約 8 個（AppHeader、NavLinks、MobileMenu、LocaleSwitcher、ThemeToggle、AppFooter、ExternalLink、error.vue），composables 約 6 個，8 條驗收標準

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 檢查 | 結果 |
|---|---|---|
| I. 規格優先 | spec 已 clarify（2 題），沒有未勾的待決事項 | ✅ |
| II. 無障礙 | Dialog、DropdownMenu 用 Reka UI（主題切換 2026-12-24 改為原生 `aria-pressed` 按鈕）；`aria-current`、跳到主要內容、焦點回復；axe 掃描納入 E2E | ✅ |
| III. 效能 | 主題 inline script 極小；字型由 @nuxt/fonts 處理；Lighthouse CI 失敗即不部署 | ✅（字型對 LCP 的影響需實測，見 R11） |
| IV. 設計系統 | 只用 `tokens.css`；`data-theme` 切換，不用 `dark:` | ✅ |
| V. 測試 | 001-AC1～AC8 各一個 Playwright 測試；純函式用 Vitest | ✅ |
| VI. 內容與程式分離 | Email、社群連結在 `data/profile.yml`；文案在 `locales/` | ✅（導覽連結是規格常數，不放資料檔，見 data-model） |
| VII. 隱私 | 關閉 i18n 語言偵測 Cookie；`localStorage` 只存主題；`useAnalytics` 在 008 前不送資料 | ✅ |
| VIII. 簡單優先 | 不用 color-mode 模組；不另產英文 404 | ✅ |
| 技術基準 | 全部照憲章第 3 節，無替換 | ✅ |

**Post-design 重新檢查**：Phase 1 的 data-model、contracts 沒有引入新的依賴或儲存，結果相同，全部通過。

## Project Structure

### Documentation (this feature)

```text
specs/001-site-shell/
├── spec.md
├── plan.md              # 本文件
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1：DOM 地標、導覽列、頁尾、composables 介面
└── tasks.md             # Phase 2（/speckit-tasks 產生）
```

### Source Code (repository root)

```text
app/
├── app.vue
├── error.vue                     # 404 頁（prerenderErrorPages）；useLocaleHead({ seo: false })，只輸出 lang
├── layouts/default.vue           # header + main#main + footer；useHead(useLocaleHead()) 輸出 lang、hreflang、canonical
├── components/
│   ├── AppHeader.vue
│   ├── NavLinks.vue
│   ├── MobileMenu.vue            # Reka UI Dialog
│   ├── LocaleSwitcher.vue        # Reka UI DropdownMenu
│   ├── ThemeToggle.vue           # 原生 <button aria-pressed>
│   ├── AppFooter.vue
│   └── ExternalLink.vue          # target=_blank rel=noopener
├── composables/
│   ├── useTheme.ts
│   ├── useNavState.ts
│   ├── useMailto.ts
│   ├── useLastUpdated.ts
│   ├── useAnalytics.ts           # 介面；008 接上 PostHog
│   └── useConsent.ts             # 介面；008 實作
└── pages/index.vue               # 暫時的首頁，002 取代
assets/css/tokens.css             # 已存在
assets/css/base.css               # 全域樣式：:focus-visible（只用 tokens）
modules/last-updated.ts           # 建置時產生 #last-updated
data/profile.yml
locales/zh-TW.json
locales/en.json
public/
tests/
├── e2e/001-site-shell.spec.ts
└── unit/                         # useNavState、useMailto、useTheme、日期格式化
nuxt.config.ts                    # i18n：prefix_except_default、locales 含 language、baseUrl（R6、R6a）
wrangler.jsonc                    # assets.directory、not_found_handling: "404-page"
lighthouserc.json
.github/workflows/ci.yml          # checkout fetch-depth: 0
```

**Structure Decision**: 單一 Nuxt 4 專案，採 Nuxt 4 預設的 `app/` 目錄；`content/`、`data/`、`locales/` 放 repo 根目錄（憲章 VI）。

## Complexity Tracking

沒有違反憲章的項目，不需要說明。
