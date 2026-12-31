# 資料模型：008 隱私權聲明、Cookie 同意與分析

## 同意狀態（ConsentState，007 已定義）

- 儲存：`localStorage["hannahtw:consent"]`，值 `granted` 或 `denied`；沒有這個鍵 = `unset`。不記錄時間、不會過期。
- 狀態轉換：`unset → granted | denied`；`granted ↔ denied`（頁尾「Cookie 設定」）。
- `unset` 與 `denied` 的行為相同。

## 橫幅開啟狀態（ConsentBanner）

- `useState("consentBannerOpen")`，只存在記憶體，不寫儲存。
- 橫幅顯示 = 已 hydrate 且（（`consent === "unset"` 且沒有開啟 GPC）或 `isBannerReopened`）；判斷寫在 `utils/consent.ts` 的 `shouldShowBanner()`。
- GPC：`navigator.globalPrivacyControl === true`。只影響橫幅要不要自動出現；PostHog 與語系 Cookie 的行為本來就是「`unset` 等同 `denied`」，不用另外處理（FR-7b）。
- `reopenBanner()` → `isBannerReopened = true`；按「接受」或「拒絕」→ `false`。

## 各狀態的瀏覽器儲存（StoragePolicy，FR-7a）

| 狀態 | Cookie | `localStorage` | `sessionStorage` |
|---|---|---|---|
| `unset` | 無 | 只有 `hannahtw:theme`（切換過主題才有） | 無 |
| `denied` | 無 | `hannahtw:theme`、`hannahtw:consent` | 無 |
| `granted` | `hannahtw_lang`（選過語言才有）、`ph_<token>_posthog`、`__ph_opt_in_out_<token>` | 同 `denied` | PostHog 工作階段鍵（`ph_` 開頭） |
| `granted → denied` | 全部刪除 | 同 `denied` | 刪除 `ph_` 開頭的鍵 |

## PostHog 對應（research R1）

| 轉換 | 動作 |
|---|---|
| 啟動時 `consent !== "granted"` 且 PostHog 記得 `granted` | `clear_opt_in_out_capturing()` + 清除 |
| 啟動時 `consent === "granted"` 且 PostHog 不是 `granted` | `opt_in_capturing({ captureEventName: false })` |
| `* → granted` | `opt_in_capturing({ captureEventName: false })` |
| `granted → denied` | `clear_opt_in_out_capturing()` + 清除 |
| `unset → denied` | 不做事 |

對應邏輯寫成純函式 `posthogConsentAction(consent, posthogStatus)`，回傳 `"opt_in" | "clear" | null`。

## 分析事件（AnalyticsEvent，FR-10）

| 事件 | 屬性 | 值 |
|---|---|---|
| `email_click` | `source` | `footer`、`service_card`、`about` |
| | `topic` | 服務卡片 `id`（只有 `service_card` 才有） |
| `service_open` | `source` | `home`、`about` |
| | `topic` | 服務卡片 `id` |
| `career_form_click` | `source` | `home`、`about` |
| `$pageview`、`$pageleave` | PostHog 內建 | |
| `$autocapture` | PostHog 內建（只有點擊） | Email 字串一律換成 `[email]`（`scrubEmails()`） |

屬性值只能是上表的固定值，不放姓名、Email（FR-12）。

## 隱私權聲明（PrivacyDoc）

- 檔案：`content/zh/privacy.md`、`content/en/privacy.md`，兩個都要有（007 成對規則）。
- front matter：`title`（字串，必填）、`updatedAt`（`YYYY-MM-DD`，必填）。
- 內文必須有五個 H2（順序不限，標題定義在 spec FR-1）：

| 項目 | 中文 H2 | 英文 H2 |
|---|---|---|
| 1 | `## 蒐集哪些資料` | `## Information Collected` |
| 2 | `## 用途` | `## How It's Used` |
| 3 | `## 保存期間與刪除` | `## Retention and Deletion` |
| 4 | `## 分析工具與 Cookie` | `## Analytics and Cookies` |
| 5 | `## 聯絡方式` | `## Contact` |

缺少任一個 → 建置失敗，錯誤訊息 `content/en/privacy.md：缺少「## Contact」`。
