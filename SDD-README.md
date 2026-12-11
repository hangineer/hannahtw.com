# hannahtw.com 的 SDD（規格驅動開發）

這個 repo 用 [GitHub Spec Kit](https://github.com/github/spec-kit) 做規格驅動開發，已經初始化完成（Spec Kit 1.5.1，整合 Claude Code）。

## 檔案位置

```
hannahtw.com/
├─ .specify/
│  ├─ memory/constitution.md         專案原則（所有階段都要遵守）
│  ├─ templates/                     spec、plan、tasks 範本
│  ├─ init-options.json              init 時的選項（代理、腳本類型、編號方式），升級 Spec Kit 時沿用
│  ├─ integration.json、integrations/ 已安裝的代理整合（Claude Code）與其檔案清單
│  ├─ feature.json                   目前在做哪個功能（不進版控，見下方）
│  └─ scripts/、workflows/           Spec Kit 內部用的腳本與流程
├─ .claude/skills/speckit-*/         Claude Code 的 Spec Kit 指令
├─ specs/
│  ├─ 001-site-shell/spec.md         導覽列、頁尾聯絡區、深淺色、404
│  ├─ 002-home/spec.md               首頁
│  ├─ 003-about/spec.md              關於我
│  ├─ 004-blog/spec.md               技術文章
│  ├─ 005-projects/spec.md           作品集
│  ├─ 006-resume/spec.md             經歷與 PDF 下載
│  ├─ 007-i18n/spec.md               中英文
│  ├─ 008-privacy-analytics/spec.md  隱私權聲明、Cookie 同意、PostHog
│  └─ 009-life-map/spec.md           生活頁與世界足跡地圖（V1.1，Draft）
├─ docs/prd.md                       產品目標、受眾、範圍、指標（為什麼做）
├─ docs/tech-spec.md                 技術實作規格（跑 plan 時的背景）
└─ assets/css/tokens.css             設計 tokens
```

跑完 plan 和 tasks 之後，每個功能資料夾裡會多出 `plan.md`、`tasks.md` 等檔案。

## 建議的開發順序

1. **001 全站框架**：先把導覽列、頁尾、主題、tokens 做好，其他頁面才有地方放。
2. **007 多語系**：路由結構早點定，後面不用改。
3. **002 首頁 → 003 關於我**
4. **004 文章 → 005 作品集 → 006 經歷**
5. **008 隱私與分析**
6. 上線後再做 **009 生活頁（V1.1）**

## 每個功能的流程

開始一個功能前，先把 `.specify/feature.json` 指向它，clarify、plan、tasks、implement 都會處理這個資料夾：

```json
{"feature_directory":"specs/002-home"}
```

在 Claude Code 裡依序執行：

1. `/speckit-specify`：spec 已經寫好了，可以跳過，或請代理檢查有沒有遺漏。
2. `/speckit-clarify`：讓代理找出 spec 裡模糊的地方，答案會寫回 spec。
3. `/speckit-plan`：附上 `docs/tech-spec.md`，產生 `plan.md`。
4. `/speckit-tasks`：拆成 `tasks.md`。
5. `/speckit-analyze`：檢查 spec、plan、tasks 三份有沒有互相矛盾或遺漏（只讀，不改檔）。
6. `/speckit-implement`：照任務實作，先寫 Playwright 測試再寫程式。

其他指令：

- `/speckit-checklist`：針對目前的功能產生自訂檢查清單（例如無障礙、SEO）。
- `/speckit-converge`：比對程式碼與 spec，把還沒做完的部分補進 `tasks.md`，再交給 implement 接著做。
- `/speckit-constitution`：修改 `.specify/memory/constitution.md` 的專案原則。

## 規則

- 決策改了：**先改 spec，再改程式**。
- spec 裡有「待決事項」沒勾掉的，先決定再開始實作。
- 每條驗收標準（例如 `F06-AC2`）都要有一個同名的 Playwright 測試。
