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
│  └─ 009-travel/spec.md             旅行足跡頁（MVP 靜態版）
├─ docs/prd.md                       產品目標、受眾、範圍、指標（為什麼做）
├─ docs/tech-spec.md                 技術實作規格（跑 plan 時的背景）
└─ assets/css/tokens.css             設計 tokens
```

跑完 plan 和 tasks 之後，每個功能資料夾裡會多出 `plan.md`、`tasks.md` 等檔案。

## spec 開頭的欄位

每份 spec 標題下方都有這兩行（這是本 repo 的慣例，不是 Spec Kit 的範本格式）：

```markdown
- 版本：MVP
- 對應 PRD：F06、全站共通功能
```

狀態**不寫在 spec 裡**，由 `pnpm spec:status` 從檔案推算，見下方「狀態」。

### 版本

版本的定義與上線條件以 `docs/prd.md` 的「4. 範圍」為準：

| 版本  | 包含的 spec                                                           | 上線條件                         |
| ----- | --------------------------------------------------------------------- | -------------------------------- |
| `MVP` | 001–009                                                               | 所有驗收標準與非功能需求全數通過 |
| `V1`  | 尚未建立（旅行足跡互動地圖、RSS、站內搜尋、Newsletter、自動 OG 圖片） | MVP 上線後依使用情形決定         |

- 新功能要排進哪個版本，**先改 PRD 的範圍表**，再寫進 spec 的「版本」欄。
- 不屬於目前版本的新想法一律先放 V1，等決定要做時再用 `/speckit-specify` 建立新的 spec（從 010 開始編號）。
- 版本有附加條件時寫在後面，例如 `**V1**（MVP 上線後才開始）`。

### 對應 PRD

填 `docs/prd.md`「功能與 spec 對照」表裡的編號（例如 `F06`），讓 spec 能連回 PRD。沒有對應 PRD 編號的需求寫「全站共通功能」。

### 驗收標準編號

驗收標準一律用 **spec 編號 + AC + 序號**，例如 `001-AC4`、`002-AC1`，每份 spec 從 `AC1` 開始依序編號，不用 PRD 的 F 編號。

- 要知道某條驗收標準屬於哪個 PRD 功能，看 spec 開頭的「對應 PRD」。
- 引用其他 spec 的驗收標準時直接寫編號，例如 003 寫「點擊行為同 002-AC7、002-AC8」。
- 新增驗收標準接在最後一號；刪掉的編號不要補號重排，避免已寫好的測試名稱對不上。

### 狀態

狀態全部自動推算，不用手寫。執行 `pnpm spec:status`：

```
目前版本：MVP

001-site-shell         MVP   可以開始（/speckit-plan）
002-home               MVP   待釐清 1 項（/speckit-clarify）
003-about              MVP   實作中 12/30
...
009-travel             MVP   實作中 32/33
```

判斷順序如下，先符合的為準：

| 狀態         | 判斷方式                                                                           |
| ------------ | ---------------------------------------------------------------------------------- |
| 完成         | `tasks.md` 的任務全部打勾 `- [x]`                                                  |
| 待實作       | 有 `tasks.md`，但一個任務都還沒打勾                                                |
| 實作中       | 有 `tasks.md`，還有沒打勾的 `- [ ]`（`/speckit-implement` 每做完一個任務就會打勾） |
| 已規劃       | 有 `plan.md`，還沒有 `tasks.md`                                                    |
| 待釐清       | spec 的「待決事項」有沒打勾的 `- [ ]`，或有 `[NEEDS CLARIFICATION]` 標記           |
| 排在下個版本 | spec 的版本晚於目前版本                                                            |
| 可以開始     | 以上都不符合                                                                       |

- **目前版本**是「還有功能沒完成的最早版本」。MVP 全部完成後，V1 的功能會自動變成「可以開始」。
- 想讓功能停在「待釐清」，就在 spec 的 `## 待決事項` 加一項 `- [ ]`；決定之後打勾或刪掉。
- 需求改了的話，先改 spec，再重新跑 `/speckit-plan`、`/speckit-tasks`。新的 `tasks.md` 會有沒打勾的任務，狀態自然變回「實作中」。
- 「完成」只代表任務全部打勾，不代表已經部署；部署由 CI 在 push 到 main 且測試全部通過時處理。

## 建議的開發順序

1. **001 全站框架**：先把導覽列、頁尾、主題、tokens 做好，其他頁面才有地方放。
2. **007 多語系**：路由結構早點定，後面不用改。
3. **002 首頁 → 003 關於我**
4. **004 文章 → 005 作品集 → 006 經歷**
5. **008 隱私與分析**
6. **009 旅行足跡**

## 每個功能的流程

開始一個功能前，先把 `.specify/feature.json` 指向它，clarify、plan、tasks、implement 都會處理這個資料夾：

```json
{ "feature_directory": "specs/002-home" }
```

在 Claude Code 裡依序執行：

1. `/speckit-specify`：spec 已經寫好的話，可以跳過，或請代理檢查有沒有遺漏。
2. `/speckit-clarify`：讓代理找出 spec 裡模糊的地方，答案會寫回 spec。
3. `/speckit-plan`：附上 `docs/tech-spec.md`，產生 `plan.md`。跑完會自動接 `/speckit-checklist`，先問你清單要檢查哪些方面，再產生檢查清單。清單要你審過、全部打勾，implement 才會開始。
4. `/speckit-tasks`：拆成 `tasks.md`。跑完會自動接 `/speckit-analyze`。
5. `/speckit-analyze`：檢查 spec、plan、tasks 三份有沒有互相矛盾或遺漏（只讀，不改檔）。
6. `/speckit-implement`：照任務實作，先寫 Playwright 測試再寫程式。跑完會自動接 `/speckit-converge`（補上沒做到的任務），再接 `/code-review`（審查程式碼，只回報不修改；要修就跑 `/code-review --fix`）。

這些自動接上的步驟設定在 `.specify/extensions.yml`（hooks）。另外，`/speckit-plan` 開始前也會先自動跑一次 `/speckit-clarify`，spec 裡沒有模糊的地方就會直接略過。

其他指令：

- `/speckit-checklist`：針對目前的功能產生自訂檢查清單（例如無障礙、SEO）。
- `/speckit-converge`：比對程式碼與 spec，把還沒做完的部分補進 `tasks.md`，再交給 implement 接著做。
- `/speckit-constitution`：修改 `.specify/memory/constitution.md` 的專案原則。

## 規則

- 決策改了：**先改 spec，再改程式**。
- spec 裡有「待決事項」沒勾掉的，先決定再開始實作。
- 每條驗收標準（例如 `001-AC4`）都要有一個同名的 Playwright 測試。
