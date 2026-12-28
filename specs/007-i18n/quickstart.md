# 驗證指南：007 多語系

## 前置

```bash
pnpm install
```

## 1. 單元測試

```bash
pnpm test:unit
```

預期通過：
- `tests/unit/localeMemory.test.ts`：根路徑跳轉判斷（data-model「RootRedirect」各分支）、Cookie 寫入與刪除規則。
- `tests/unit/contentValidate.test.ts`：缺另一語系時報錯、草稿與外部文章例外。
- `tests/unit/siteData.test.ts`、`profileSchema.test.ts`：缺 `en` 時錯誤訊息含 `.en`。

## 2. E2E

```bash
pnpm test:e2e tests/e2e/007-i18n.spec.ts
```

預期 007-AC1～AC6（含 AC3a～AC3c）全部通過。之後跑完整的 `pnpm test:e2e`，確認既有測試在 `locale: "zh-TW"` 與新增的英文測試資料下仍通過。

## 3. 建置失敗

```bash
mv content/en/about.md /tmp/about.en.md && pnpm generate; mv /tmp/about.en.md content/en/about.md
```

預期建置失敗並列出 `content/en/about.md`。

## 4. 手動檢查（`pnpm generate && pnpm preview:cf`，開 http://localhost:8787）

| 步驟 | 預期 |
|---|---|
| Chrome 語言設英文、無痕視窗開 `/` | 跳到 `/en`，DevTools → Application → Cookies 為空 |
| 同上，開 `/blog/<slug>` | 停在中文，不跳到 `/en/blog/<slug>` |
| 在 `/en` 點語系選單的「中」 | 停在 `/`，不會被彈回 `/en` |
| DevTools 執行 `localStorage.setItem("hannahtw:consent","granted")` 後重新整理，切換成 EN，關閉分頁再開 `/` | 跳到 `/en`，Cookie 有 `hannahtw_lang=en` |
| 檢視 `/blog/page/2` 原始碼 | 英文 hreflang 指向存在的頁面（正式內容兩語系頁數不同時才會指向 `/en/blog`） |

## 5. Lighthouse

```bash
pnpm lhci
```

預期 `/` 量到的是中文首頁（不是 `/en`），四項 ≥ 95。
