# 驗證指南：008 隱私權聲明、Cookie 同意與分析

## 前置

```bash
pnpm install
```

## 1. 單元測試

```bash
pnpm test:unit
```

預期通過：
- `tests/unit/analytics.test.ts`：`posthogConsentAction()` 各轉換（data-model「PostHog 對應」）、`scrubEmails()` 把 `$el_text`、`$elements_chain`、`attr__href` 的 Email 換掉、`posthogOptions()` 含 contracts §4 的每一項。
- `tests/unit/contentValidate.test.ts`：隱私權聲明缺 H2 時報錯並指出檔案與標題。

## 2. E2E

```bash
pnpm test:e2e tests/e2e/008-privacy-analytics.spec.ts tests/e2e/storage.spec.ts
```

預期 008-AC1～AC12 全部通過；AC10 用 `addInitScript` 設定 `navigator.globalPrivacyControl = true`。AC7、AC8、AC11、AC12 從攔截到的 PostHog 請求檢查事件與內容（research R7）。之後跑完整的 `pnpm test:e2e`，確認橫幅出現後既有測試仍通過。

## 3. 建置失敗

```bash
cp content/en/privacy.md /tmp/privacy.en.md && sed -i '' '/^## Contact/d' content/en/privacy.md && pnpm generate; mv /tmp/privacy.en.md content/en/privacy.md
```

預期建置失敗並列出 `content/en/privacy.md：缺少「## Contact」`。

## 4. Lighthouse

```bash
E2E_FIXTURES=1 pnpm generate && pnpm lhci
```

不帶 PostHog 金鑰建置，預期每頁四項 ≥ 95，腳本總量 ≤ 160 KB。PostHog 的 80 KB 上限由 E2E 檢查（憲章 III 5.0.0）。

## 5. 上線前手動檢查（正式金鑰，`pnpm generate && pnpm preview:cf`）

| 步驟 | 預期 |
|---|---|
| PostHog 專案設定 → Web analytics | 「Enable cookieless tracking」已開啟 |
| 無痕視窗開首頁、不按橫幅、瀏覽兩頁 | DevTools 的 Cookies、Session Storage 為空；PostHog Activity 看到兩筆頁面瀏覽，沒有地理位置 |
| 按「拒絕」，再瀏覽一頁 | 同上；Local Storage 只有 `hannahtw:consent`（與切換過的 `hannahtw:theme`） |
| 頁尾「Cookie 設定」→「接受」 | 出現 `ph_…_posthog` Cookie；之後的事件有地理位置 |
| 點頁尾 Email | PostHog 看到 `email_click`；`$autocapture` 事件裡沒有 Email 地址 |
| 「Cookie 設定」→「拒絕」 | `ph_` Cookie、`hannahtw_lang`、Session Storage 的 `ph_` 鍵全部消失 |
