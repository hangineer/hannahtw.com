# 需求審閱清單：003 關於我（併入經歷）

**用途**：實作前檢查 003 spec 在 2026-12-30 併入經歷頁後，需求寫得是否完整、清楚、一致（不是檢查程式）
**建立日期**：2026-12-30
**對應功能**：[spec.md](../spec.md)

**說明**：這份清單由 `/speckit-checklist` 依功能內容產生。
**審閱者負責**：只有審閱者確認該項需求寫得夠好時，才勾選 `[x]`。
**勾選的意思**：`[x]` 代表這一項的需求品質已審閱通過，不代表已經實作。

## 需求完整性

- [x] CHK001 原 006 的每一條需求（FR-1～FR-9），是否都有明確的去向：搬進 003、刻意移除，或寫進「不在範圍」？[Completeness, Spec §不在範圍、006 spec 開頭]
- [x] CHK002 工作經歷「至少 1 筆，0 筆時建置失敗」之外，是否定義了 `highlights` 數量、年月格式錯誤時的錯誤訊息格式？[Completeness, Spec §FR-2、data-model「WorkItem」]
- [x] CHK003 社群與證照區塊內，志工清單和證照清單之間是否需要小標，spec 是否有寫？[Gap, Spec §FR-7b]
- [x] CHK004 刪除「最近在做的事」後，`data/now.yml` 只剩首頁使用，001 FR-8a 的頁尾日期來源是否已對應更新？[Completeness, Spec §FR-10]
- [x] CHK005 `content/*/about.md` 故事「不寫年資、部門、人數」是內容規範而非建置檢查，是否有地方記錄由誰、何時檢查？[Gap, Spec §FR-1a]

## 需求清楚度

- [x] CHK006 「六角學院專題教練這類長期兼職也放在這裡」的「這類」是否有判斷標準，能分辨哪些經歷放工作、哪些放志工？[Ambiguity, Spec §FR-2]
- [x] CHK007 時間軸「看得出是時間軸」以外，三欄版面的欄寬或比例是否有可驗證的描述？[Clarity, Spec §FR-2a]
- [x] CHK008 目前在職「實心圓點和強調色」是否指明使用哪個 token？[Clarity, Spec §FR-2a]
- [x] CHK009 `headline` 作為「全站職稱」，其他頁（例如首頁、文章作者卡）是否也要改用它，spec 是否寫清楚範圍？[Ambiguity, Spec §FR-1]
- [x] CHK010 「社群與證照」三種標題的英文文案是否在 spec 或 data-model 定義？[Clarity, Spec §FR-7b、data-model「介面文案」]

## 需求一致性

- [x] CHK011 003 spec 的區塊順序、003-AC14、contracts §1 頁面結構表三者是否完全一致？[Consistency, Spec §頁面結構、§003-AC14]
- [x] CHK012 003 FR-8 的服務副標文案與 locales、002 的服務視窗行為描述是否一致？[Consistency, Spec §FR-8、002 spec FR-15]
- [x] CHK013 001 FR-2（導覽四個連結）、001-AC1、001 data-model 導覽常數是否都已拿掉「經歷」？[Consistency, Spec §003-AC13]
- [x] CHK014 007（`/resume` 例子）、008（橫幅出現頁面、事件表）是否沒有殘留 `/resume` 或「點卡片直接寄信」的描述？[Consistency]
- [x] CHK015 憲章第 1 節「履歷是其中一頁」與「經歷併入關於我」的說法是否需要同步修正？[Conflict, 憲章 §1]
- [x] CHK016 驗收編號 003-AC2 在改版前後意義不同（近況 → 區塊順序），是否會和舊測試或紀錄混淆？[Consistency, Traceability]

## 驗收標準品質

- [x] CHK017 003-AC3 的「標示為目前在職」是否有可觀察的判斷依據（屬性或文字）？[Measurability, Spec §003-AC3]
- [x] CHK018 003-AC13「回應 404」是否指明是靜態建置後在 Cloudflare 上的行為，還是 `nuxt generate` 輸出沒有該檔案？[Measurability, Spec §003-AC13]
- [x] CHK019 FR-2a 的手機與桌機時間軸版面，是否有對應的驗收標準，或明確說明只做手動檢查？[Coverage, Spec §FR-2a]

## 情境與邊界

- [x] CHK020 工作經歷只有 1 筆時，時間軸的直線是否該顯示，spec 是否有寫？[Edge Case, Spec §FR-2a]
- [x] CHK021 兩筆工作的 `start` 相同、或多筆同時沒有 `end`（同時兼職）時，排序與「目前在職」樣式是否有定義？[Edge Case, data-model「WorkItem」]
- [x] CHK022 志工年份跨很多年（例如 5 個以上）時，顯示方式是否有上限或折行規則？[Edge Case, Spec §FR-7]

## 非功能需求

- [x] CHK023 頁面變長後，是否需要頁內目錄或「跳到工作經歷」錨點，spec 是否明確排除或要求？[Gap, Non-Functional]
- [x] CHK024 刪除列印履歷後，`/about` 被列印時的行為是否需要定義（沿用全站列印規則即可）？[Assumption, Spec §不在範圍、research R17]

## Notes

- 只有審閱確認需求寫得夠好時才勾選 `[x]`
- 還需要釐清、修正或審閱的項目保持未勾選
- `/speckit-implement` 會讀勾選狀態當作門檻，但不會改動勾選
- 有發現可以直接寫在項目後面
