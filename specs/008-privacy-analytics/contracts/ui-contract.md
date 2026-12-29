# 介面約定：008 隱私權聲明、Cookie 同意與分析

## 1. Cookie 同意橫幅（`CookieConsent.vue`）

```html
<section role="region" aria-label="Cookie 同意" data-print-hide data-testid="cookie-consent">
  <p>…說明文字… <a href="/privacy">隱私權聲明</a></p>
  <button type="button">接受</button>
  <button type="button">拒絕</button>
</section>
```

- 英文版：`aria-label="Cookie consent"`，按鈕 `Accept`／`Decline`，連結指向 `/en/privacy`。文字放 `locales/*.json` 的 `consent.*`。
- 只在 client 顯示（research R8）；GPC 開啟且未選擇時不自動出現（FR-7b）；`position: fixed` 貼在畫面底部，放在 layout 與 `error.vue` 的最後；顯示時頁面底部留出同高的空間。
- 兩個按鈕同樣的樣式與大小（FR-4）；顏色只用 tokens。
- 「接受」呼叫 `useConsent().grant()`、「拒絕」呼叫 `deny()`，橫幅關閉。
- 焦點：從頁尾「Cookie 設定」打開時移到「接受」；選擇後回到「Cookie 設定」。首次造訪不搶焦點。

## 2. `useConsent()`（擴充 007 contracts §2）

```ts
useConsent(): {
  state: Readonly<Ref<ConsentState>>   // 007
  grant(): void                        // 007
  deny(): void                         // 007
  reopen(): void                       // 008：打開橫幅（頁尾「Cookie 設定」）
  bannerOpen: Readonly<Ref<boolean>>   // 008：reopen() 打開過、還沒選擇
}
```

## 3. `useAnalytics()`（001 contracts §5 的介面不變）

```ts
useAnalytics(): { track(event: string, props?: Record<string, string>): void }
```

- 每次呼叫照舊觸發 `window` 的 `hannahtw:track` 事件（測試用，001）。
- 有金鑰時送到 PostHog：已載入就直接 `capture`，還沒載入就排隊，載入後送出（research R6）。

## 4. PostHog 設定（`app/utils/analytics.ts` 的 `posthogOptions()`）

| 選項 | 值 |
|---|---|
| `api_host` | `runtimeConfig.public.posthogHost` |
| `defaults` | `"2026-08-30"` |
| `cookieless_mode` | `"on_reject"` |
| `opt_out_capturing_by_default` | `true` |
| `persistence`、`opt_out_capturing_persistence_type` | `"cookie"` |
| `cookie_expiration` | `365`（明確寫出，與隱私權聲明的「1 年」一致） |
| `capture_pageview` | `"history_change"` |
| `autocapture` | `{ dom_event_allowlist: ["click"] }` |
| `capture_heatmaps`、`capture_dead_clicks`、`rageclick`、`capture_exceptions`、`capture_performance` | `false` |
| `disable_session_recording`、`disable_surveys`、`disable_conversations`、`disable_product_tours` | `true` |
| `disable_external_dependency_loading`、`advanced_disable_flags` | `true` |
| `person_profiles` | `"identified_only"` |
| `before_send` | `scrubEmails` |
| `extensionClasses` | `autocapture`、`historyAutocapture` |

環境變數：`NUXT_PUBLIC_POSTHOG_KEY`（空值＝不載入 PostHog）、`NUXT_PUBLIC_POSTHOG_HOST`（`https://us.i.posthog.com` 或 `https://eu.i.posthog.com`，依 PostHog 專案所在區域）。兩者都是公開值，放 GitHub Actions 的 variables。

## 5. Email 連結

頁尾、服務卡片、關於我頭部的 `mailto:` 連結都加 `class="ph-sensitive"`（research R3）。之後新增的 Email 連結也要加；漏加時由 `before_send` 的 `scrubEmails()` 擋下。

## 6. 隱私權聲明頁

- 網址：`/privacy`、`/en/privacy`；`<title>` 為 `隱私權聲明 · Hannah Wang`／`Privacy · Hannah Wang`。
- 內容來自 `content/{zh,en}/privacy.md`，五個 H2 見 data-model「PrivacyDoc」。
- 頁面最後顯示 `<time datetime="YYYY-MM-DD">` 的最後更新日期。
