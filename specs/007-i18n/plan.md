# 實作計畫：007 多語系

**Branch**: `007-i18n` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Input**：`specs/007-i18n/spec.md`

## 摘要

001 已經做好語系路由（`/en` 前綴）、`<html lang>`／hreflang／canonical 與語系選單；002 起的 yml 都分 `zh`／`en`。007 補上：

- **根路徑偵測**：`/` 的 head inline script 依「語系 Cookie → 瀏覽器語言」決定是否跳到 `/en`，爬蟲不跳（R1）。
- **同意後才記住**：`useConsent()` 加上同意狀態；同意時才寫 `hannahtw_lang` Cookie，撤回時刪除（R2、R3）。
- **內容成對檢查**：content-validate 比對中英檔名，缺一邊就建置失敗；草稿與外部文章例外（R4）。
- **yml 錯誤路徑**：缺語言欄位時精確指出 `.zh` 或 `.en`（R5）。
- **分頁的另一語系頁**：另一語系沒有第 N 頁時，切換與 hreflang 指向列表第一頁（R6）。
- **測試環境語言**：Playwright 與 Lighthouse 固定 zh-TW（R7）。

## 技術背景

**語言／版本**：TypeScript 5（strict），Node 24，pnpm 12（同 001～006）

**主要依賴**：沿用 Nuxt 4.7、@nuxtjs/i18n 10.8（`detectBrowserLanguage: false` 維持不變）、@nuxt/content 3.17、@nuxtjs/sitemap 9.4、Reka UI 2.12。**不新增套件**。

**資料來源**：無後端。建置時讀 `content/{zh,en}/`、`data/*.yml`；瀏覽器端只讀寫 `localStorage["hannahtw:consent"]` 與 `hannahtw_lang` Cookie。

**測試**：
- Vitest：`rootRedirectTarget()`、語系 Cookie 規則、`validateContent()` 成對檢查、`checkLocalized()` 錯誤路徑。
- Playwright：007-AC1～AC6、AC3a～AC3c（`tests/e2e/007-i18n.spec.ts`）。AC3 系列用 `validateContent()`／`validate*()` 對暫存資料夾驗證（沿用 004 的做法）；AC5、AC6 用 `test.use({ locale })` 與 `addInitScript` 預設同意狀態。
- axe、Lighthouse CI：不新增頁面，維持現有網址清單。

**目標平台**：靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**專案類型**：網站（單一 Nuxt 專案）

**效能目標**：inline script < 1 KB 且只在 `/` 輸出；中文訪客無額外請求。英文訪客的 `/` 多一次跳轉（繪製前完成）。

**限制**：無伺服器端程式；同意前不寫任何 Cookie（008 FR-7a）。

**規模**：2 個語系；內容檔數十個。

## 憲章檢查

*GATE：Phase 0 前檢查，Phase 1 後再檢查。*

| 原則 | 結果 | 說明 |
|---|---|---|
| I 規格優先 | ✅ | spec 已 clarify，無待確認事項 |
| II 無障礙 | ✅ | 語系選單沿用 Reka UI DropdownMenu；選項有 `lang` 屬性；不新增互動元件 |
| III 效能 | ✅ | inline script 極小、只在 `/`；Lighthouse 固定 zh-TW 量測（R7） |
| IV 設計系統 | ✅ | 無新樣式 |
| V 測試 | ✅ | 每條 AC 有 Playwright 測試；邏輯有 Vitest |
| VI 內容與程式分離 | ✅ | 新增文章只要放兩個同名檔；成對規則在建置檢查 |
| VII 隱私 | ✅ | 語系 Cookie 只在同意後寫入、撤回即刪除 |
| VIII 簡單優先 | ✅ | 不用 Worker 腳本，跳轉在瀏覽器端完成 |

Phase 1 後再檢查：無違反，不需要 Complexity Tracking。

## 專案結構

### 文件

```text
specs/007-i18n/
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
├── utils/localeMemory.ts            # 新增：rootRedirectTarget()、ROOT_REDIRECT_SCRIPT、Cookie 讀寫
├── composables/useConsent.ts        # 擴充：state、grant()、deny()
├── composables/useAlternatePath.ts  # 新增：分頁覆寫另一語系路徑（R6）
├── plugins/locale-memory.client.ts  # 新增：同意狀態變化時寫入／刪除 Cookie
├── pages/index.vue                  # 中文時輸出 ROOT_REDIRECT_SCRIPT
├── pages/blog/page/[page].vue       # 另一語系頁數不足時設定 useAlternatePath
├── components/LocaleSwitcher.vue    # 點選時記住語系；讀 useAlternatePath
└── layouts/default.vue              # hreflang 讀 useAlternatePath
modules/
├── content-validate.ts              # 中英成對檢查
├── site-data.ts                     # checkLocalized 分別回報 .zh／.en
└── profile-schema.ts                # 同上
tests/
├── e2e/007-i18n.spec.ts             # 新增
├── fixtures/content/en/blog/        # 補 post-d～post-l
├── unit/localeMemory.test.ts        # 新增
├── unit/contentValidate.test.ts、siteData.test.ts、profileSchema.test.ts  # 擴充
playwright.config.ts                 # locale: "zh-TW"
lighthouserc.json                    # chromeFlags: "--lang=zh-TW"
```

**結構決定**：沿用現有 Nuxt 結構。沒有新元件：跳轉邏輯是 head script，記憶邏輯是 plugin／composable（`useAlternatePath` 由 layout 與 LocaleSwitcher 共用）。

## 影響既有功能

- **E2E 測試資料**：補 9 篇英文文章後，`tests/e2e/002-home.spec.ts` 的「英文只有 2 篇」（002-AC10）要改用其他方式製造 2 篇的情境（例如 `app/e2e/HomeVariant.vue`）；003、004 依英文文章數的斷言要一併檢查。
- **正式內容**：`content/zh/blog/hello-world.md` 沒有英文版，維持 `draft: true`（Hannah 決定），依 FR-5 草稿例外不檢查成對。
- **008**：同意橫幅呼叫 `useConsent().grant()`／`deny()`；`hannahtw:consent` 會成為 `localStorage` 的第二個必要鍵，storage.spec 在「已選擇」情境需允許它（008 FR-7a 本來就列了這兩項）。

## Complexity Tracking

無。
