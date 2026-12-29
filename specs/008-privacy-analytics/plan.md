# 實作計畫：008 隱私權聲明、Cookie 同意與分析

**Branch**: `008-privacy-analytics` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

**Input**：`specs/008-privacy-analytics/spec.md`

## 摘要

001 已有頁尾連結、「Cookie 設定」按鈕與 `useAnalytics()` 介面；007 已有 `useConsent()` 的同意狀態與語系 Cookie。008 補上：

- **同意橫幅**：`CookieConsent.vue`，client 才顯示、固定在底部、不阻擋操作；`reopen()` 從頁尾重新打開；瀏覽器開啟 GPC 時視同拒絕、不自動出現（R8）。
- **PostHog**：`cookieless_mode: "on_reject"` + `opt_out_capturing_by_default: true`，未選擇與拒絕都以無 Cookie 方式記錄、不寫任何儲存；接受後才用 Cookie（R1、R2）。拒絕時**不**呼叫 `opt_out_capturing()`，spec FR-9 已依此修改。
- **自動擷取點擊**：只擷取點擊；`mailto:` 連結加 `ph-sensitive`，`before_send` 再遮蔽 Email（R3）；熱點圖、錄影與遠端設定全關（R4）。
- **載入**：slim 版 posthog-js 約 76 KB（gzip），`onNuxtReady()` 後動態載入；載入前的事件排隊（R5、R6）。
- **隱私權聲明**：`content/{zh,en}/privacy.md`，建置時檢查五個 H2（R9）。

## 技術背景

**語言／版本**：TypeScript 5（strict），Node 24，pnpm 12（同 001～007）

**主要依賴**：沿用 Nuxt 4.7、@nuxtjs/i18n 10.8、@nuxt/content 3.17。**新增 `posthog-js`**（只用 `dist/module.slim` 與 `dist/extension-bundles`）。

**資料來源**：無後端。建置時讀 `content/{zh,en}/privacy.md`；瀏覽器端讀寫 `localStorage["hannahtw:consent"]`，同意後 PostHog 寫自己的 Cookie。

**測試**：
- Vitest：`posthogConsentAction()`、`scrubEmails()`、`posthogOptions()`（`tests/unit/analytics.test.ts`）；隱私權聲明 H2 檢查（`contentValidate.test.ts`）。
- Playwright：008-AC1～AC12（`tests/e2e/008-privacy-analytics.spec.ts`）；`storage.spec.ts` 擴充「已拒絕」情境。PostHog 請求以 `page.route()` 攔截（R7）。
- axe、Lighthouse CI：加 `/privacy`、`/en/privacy`；axe 也會掃到橫幅。

**目標平台**：靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**專案類型**：網站（單一 Nuxt 專案）

**效能目標**：首頁腳本總量（不含 PostHog）≤ 160 KB、PostHog ≤ 80 KB（gzip，憲章 III 5.0.0）；PostHog 不在首次繪製的關鍵路徑；橫幅 `position: fixed`，CLS 不增加。

**限制**：同意前（含未選擇）不寫任何 Cookie 與 PostHog 的瀏覽器儲存（FR-7a、FR-9a）；PostHog 專案需開啟無 Cookie 追蹤。

**規模**：1 個新元件、1 個新頁面內容（2 語系）、2 個自訂事件。

## 憲章檢查

*GATE：Phase 0 前檢查，Phase 1 後再檢查。*

| 原則 | 結果 | 說明 |
|---|---|---|
| I 規格優先 | ✅ | spec 已 clarify；PostHog 查證後的 FR-8、FR-9 差異已先改 spec |
| II 無障礙 | ✅ | 橫幅是非強制區塊，只有兩個按鈕與一個連結，不需 Reka UI（R8）；焦點規則見 contracts §1；axe 會掃到橫幅 |
| III 效能 | ✅ 憲章 5.0.0 | 首頁 JS 約 151.4 KB，加上 PostHog（73.9 KB）會超過 150 KB，現有 JS 減不了那麼多（tasks T001～T006）。Hannah 選擇修改憲章：延遲載入的分析程式另計、上限 80 KB；Lighthouse 用不含金鑰的建置量測（R5、R7） |
| IV 設計系統 | ✅ | 橫幅只用 tokens |
| V 測試 | ✅ | 每條 AC 有 Playwright 測試；同意對應與 Email 遮蔽有 Vitest |
| VI 內容與程式分離 | ✅ | 聲明文字在 `content/`；介面文字在 `locales/` |
| VII 隱私 | ✅ | 同意前無 Cookie、無 GeoIP；事件不含 Email；金鑰是公開值，用 `NUXT_PUBLIC_*` |
| VIII 簡單優先 | ✅ | 不自架後端；不用 `@posthog/nuxt`（它載入完整版 posthog-js） |

Phase 1 後再檢查：無違反。III 的 JS 預算要實作時量測才能確認，列為第一個任務。

## 專案結構

### 文件

```text
specs/008-privacy-analytics/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui-contract.md
└── tasks.md          # /speckit-tasks 產生
```

### 程式碼

```text
app/
├── components/CookieConsent.vue     # 新增：橫幅（spec FR-3 指定的元件；只在 client 顯示）
├── analytics/posthog.ts             # 新增：動態載入的設定模組（slim posthog-js + extensions）
├── utils/analytics.ts               # 新增：posthogOptions()、posthogConsentAction()、scrubEmails()
├── plugins/posthog.client.ts        # 新增：onNuxtReady 後載入、依同意狀態切換
├── composables/useConsent.ts        # 擴充：reopen()、bannerOpen
├── composables/useAnalytics.ts      # 擴充：送到 PostHog，載入前排隊
├── layouts/default.vue              # 加 <CookieConsent />
├── error.vue                        # 加 <CookieConsent />（404 不套 layout，自己有頁尾）
├── pages/privacy.vue                # 取代暫時頁面，顯示 content
├── components/AppFooter.vue、ServiceCard.vue、pages/about.vue  # mailto 連結加 ph-sensitive
content/
├── zh/privacy.md、en/privacy.md     # 新增
content.config.ts                    # 新增 privacy_zh、privacy_en collection
modules/content-validate.ts          # 隱私權聲明五個 H2
locales/zh-TW.json、en.json          # consent.*、privacy.*
nuxt.config.ts                       # runtimeConfig.public.posthogKey／posthogHost；E2E 建置用假金鑰
tests/
├── e2e/008-privacy-analytics.spec.ts  # 新增
├── e2e/storage.spec.ts              # 擴充
├── e2e/helpers.ts                   # PostHog 請求攔截、預設同意狀態
├── unit/analytics.test.ts           # 新增
└── unit/contentValidate.test.ts     # 擴充
lighthouserc.json                    # 加 /privacy、/en/privacy
playwright.config.ts                 # 建置時帶入假的 PostHog 金鑰與 api_host
```

**結構決定**：沿用現有 Nuxt 結構。`CookieConsent.vue` 由 layout 與 `error.vue` 共用（404 不套 layout），又只在 client 顯示，所以獨立成元件；PostHog 設定放 `app/analytics/`（不在 auto-import 目錄），確保只有動態 import 會載入它。

## 影響既有功能

- **既有 E2E**：每頁都會出現橫幅，可能蓋住頁尾等底部元素（手機尤其明顯）。`playwright.config.ts` 的 `use.storageState` 預設把 `hannahtw:consent` 設成 `denied`，既有測試共用；`storage.spec.ts`、008 的測試改回首次造訪的空 `storageState`。
- **storage.spec.ts**：既有「只有 `hannahtw:theme`」的情境維持（未選擇）；新增「拒絕後」允許 `hannahtw:consent`。
- **007 語系 Cookie**：不變；008-AC5 會從橫幅實際走一次「同意 → 撤回」，補上 007 research R3 留下的覆蓋。
- **`useAnalytics()`**：介面不變，ServiceCard、AppFooter、about 的呼叫不用改。
- **部署**：GitHub Actions 加 `NUXT_PUBLIC_POSTHOG_KEY`、`NUXT_PUBLIC_POSTHOG_HOST` 兩個 variables；PostHog 專案開啟無 Cookie 追蹤（quickstart §5）。

## Complexity Tracking

無。
