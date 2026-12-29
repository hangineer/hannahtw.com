# 001 全站框架：UI Contract

這份合約定義外框對**使用者、輔助科技、測試與其他功能**公開的介面。Playwright 測試和 002～009 都依這份合約撰寫；改動任何一項要先改這裡與 spec。

## 1. DOM 地標與錨點

| 元素 | 合約 |
|---|---|
| `<header>` | 包含導覽列；整頁只有一個 |
| `<nav>` | `aria-label` 為 `nav.main` 文案（「主要導覽」／「Main」） |
| `<main id="main">` | 每頁唯一；頁首有「跳到主要內容」連結指向 `#main` |
| `<footer>` | 包含 `id="contact"` 的聯絡區（FR-6），002、003 的「聯絡 →」與「聊聊合作 →」都捲動到這個錨點 |

## 1a. 語系 head（007 FR-3，見 research R6a）

| 頁面 | 合約 |
|---|---|
| 一般頁面（經過 `layouts/default.vue`） | `<html lang="zh-TW">` 或 `<html lang="en">`；`<link rel="alternate" hreflang="zh-TW">`、`hreflang="en"`、`hreflang="x-default"`（指向中文）；`<link rel="canonical">`。所有網址以 `https://hannahtw.com` 開頭 |
| 404（`error.vue`） | 只有 `<html lang>`；**沒有** hreflang 與 canonical |

002～009 的頁面不要自己輸出這些標籤；需要額外的 meta（例如 OG 圖）時另外呼叫 `useSeoMeta`。

## 2. 導覽列

- 連結依序為 about、blog、projects、resume、travel（FR-2），中文路徑無前綴，英文加 `/en`。
- 目前位置：`aria-current="page"` 或 `aria-current="true"`，兩者都帶 `data-active`（FR-4，規則見 data-model「導覽連結」）。
- 語系切換：連到 `useSwitchLocalePath()` 產生的對應網址，保留目前頁面（007 FR-2）。
- 主題切換：原生 `<button type="button">`，`aria-pressed` 反映是否為淺色（`"true"`／`"false"`），`aria-label` 隨狀態變化。
- 手機（< 768 px）：選單按鈕 `aria-label="nav.menu"`、`aria-expanded`；開啟後為 `role="dialog"`，Esc／點遮罩關閉，焦點回到選單按鈕。

## 3. 頁尾

| 項目 | 合約 |
|---|---|
| Email | `<a href="mailto:hanforwork896@gmail.com">`，點擊呼叫 `track('email_click', { source: 'footer' })` |
| LinkedIn、GitHub | `target="_blank" rel="noopener"` |
| 隱私權聲明 | 連到 `/privacy`（英文 `/en/privacy`） |
| Cookie 設定 | `<button>`，點擊呼叫 `useConsent().reopenBanner()`（008 實作橫幅） |
| 最後更新日期 | `<time datetime="YYYY-MM-DD">`，依語系格式化；沒有內容來源的頁面不輸出 |

## 4. 主題

- `<html data-theme="dark|light">` 由 head 的 inline script 設定；靜態 HTML 本身沒有這個屬性，沒有屬性時就是深色。`data-theme` 不交給 `useHead`／`htmlAttrs` 管理（會在 hydration 時被重設）。
- head 中的 inline script 必須在第一個 stylesheet 之前執行，並在 `localStorage` 讀取失敗時（例如隱私模式）安靜地使用預設值。

## 5. 供其他功能使用的 composables

| 名稱 | 簽名 | 由誰實作 |
|---|---|---|
| `useTheme()` | `{ theme: Ref<'dark'\|'light'>, toggle(): void }` | 001 |
| `useMailto()` | `(subject?: string) => string`，產生 `mailto:` 網址，主旨經 `encodeURIComponent` | 001（002 的服務卡片沿用） |
| `useAnalytics()` | `{ track(event: string, props?: Record<string, string>): void }` | 001 定義介面（不送資料）；008 接上 PostHog 與同意狀態，見 008 contracts §3 |
| `useConsent()` | `{ consent, isBannerReopened, grant(), deny(), reopenBanner(): void }`，完整簽名見 007 contracts §2 | 001 定義 `reopenBanner`（no-op）；007 實作 `consent`、`grant`、`deny`；008 實作 `isBannerReopened`、`reopenBanner` 與橫幅 |
| `useLastUpdated()` | `() => Date \| null`，依目前頁面的 `contentSources` 回傳最新日期 | 001 |

## 6. 404

- 任何不存在的網址：HTTP 404 + 自訂頁（Cloudflare `not_found_handling: "404-page"`）。
- 內容中英並列；只提供回首頁的連結。
- 一樣有 header 與 footer，但頁尾沒有最後更新日期。
