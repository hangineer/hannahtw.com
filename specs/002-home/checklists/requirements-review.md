# 需求審閱清單：002 首頁（服務視窗）

**用途**：實作前檢查 002 spec 在 2026-12-30 加入服務視窗後，需求寫得是否完整、清楚、一致（不是檢查程式）
**建立日期**：2026-12-30
**對應功能**：[spec.md](../spec.md)

**說明**：這份清單由 `/speckit-checklist` 依功能內容產生。
**審閱者負責**：只有審閱者確認該項需求寫得夠好時，才勾選 `[x]`。
**勾選的意思**：`[x]` 代表這一項的需求品質已審閱通過，不代表已經實作。

## 需求完整性

- [x] CHK001 每張服務卡片的 `details`、`proofs` 真實內容由誰、何時提供，佔位內容上線前怎麼擋下，spec 是否有寫？[Gap, Spec §FR-15a、data-model「上線資料」]
- [x] CHK002 視窗的圖示、標題、說明、清單、聯絡按鈕之間的視覺層級（字級、間距）是否有定義，或明確交給設計稿？[Gap, Spec §FR-15a]
- [x] CHK003 「經驗與實績」的連結除了新分頁，是否需要和其他外部連結一樣有「（在新分頁開啟）」螢幕閱讀器文字？[Completeness, Spec §FR-15a、§002-AC17]
- [x] CHK004 沒有 JS 時卡片點了沒反應，這個取捨是否寫進 spec（目前只在 research R12）？[Gap, Assumption]

## 需求清楚度

- [x] CHK005 「從底部滑上來」「淡入」的動畫時間長度是否有數值？[Clarity, Spec §FR-15]
- [x] CHK006 768 px 這個斷點在剛好 768 px 時屬於抽屜還是對話框，spec 與 contract 的寫法（「以下」「≥」）是否一致？[Ambiguity, Spec §FR-15、contracts §4]
- [x] CHK007 「最高 85% 畫面高度」指的是可見視窗高度（含瀏覽器網址列縮放）還是版面高度，是否寫清楚？[Clarity, Spec §FR-15]
- [x] CHK008 FR-15c「視窗元件只在第一次開啟時載入」是需求還是實作做法，是否應該只保留可量測的 JS 上限？[Clarity, Spec §FR-15c]

## 需求一致性

- [x] CHK009 首頁和關於我的服務區塊，標題列右側「聊聊合作 →」、副標的有無是否在兩份 spec 一致描述？[Consistency, Spec §FR-12、003 §FR-8]
- [x] CHK010 `service_open`、`email_click`、`career_form_click` 的觸發點與 `source` 值，在 002 spec、002 contracts §5、008 spec 事件表、008 data-model 是否完全一致？[Consistency, Spec §FR-13]
- [x] CHK011 002-AC6「卡片張數與順序」與 contracts §4「1～9 個」、data-model 的筆數規則是否一致？[Consistency]
- [x] CHK012 視窗標題用 `<h2>`、卡片名稱用 `<h3>`，同一個服務名稱在頁面上出現兩種層級，是否符合 003 R7 的標題層級規則？[Consistency, contracts §4]

## 驗收標準品質

- [x] CHK013 002-AC15「在畫面中央」「貼齊底部」是否有可量測的判斷方式（例如元素邊界與 viewport 的距離）？[Measurability, Spec §002-AC15]
- [x] CHK014 FR-15 的「減少動態時不做動畫」是否有對應的驗收標準？[Coverage, Spec §FR-15]
- [x] CHK015 FR-15c 的 JS 上限是否有驗收標準，或明確說明由 Lighthouse CI 涵蓋？[Coverage, Spec §FR-15c]
- [x] CHK016 視窗開啟時背景不能捲動，是否有驗收標準？[Coverage, Spec §FR-15b]

## 情境與邊界

- [x] CHK017 `details` 或 `proofs` 文字很長、讓手機抽屜內容超過 85% 時，聯絡按鈕要固定在底部還是跟著內容捲動，spec 是否有定義？[Edge Case, Spec §FR-15]
- [x] CHK018 視窗開著時切換語系或深淺色主題，視窗要關閉還是保留，是否有定義？[Edge Case, Gap]
- [x] CHK019 點「寫信給我」後視窗要不要自動關閉，是否有定義？[Gap, Spec §FR-15b]
- [x] CHK020 使用者按瀏覽器「上一頁」時，開著的視窗是關閉還是離開頁面，是否有定義？[Edge Case, Gap]

## 非功能需求

- [x] CHK021 視窗在深淺兩色的對比與 axe 掃描要求，是否寫進驗收或 quickstart 以外的地方？[Non-Functional, Spec §FR-15]
- [x] CHK022 `hydrate-on-interaction` 在不同瀏覽器第一下點擊的行為差異（research R11 備案），是否需要寫成可驗收的需求？[Assumption, research R11]

## Notes

- 只有審閱確認需求寫得夠好時才勾選 `[x]`
- 還需要釐清、修正或審閱的項目保持未勾選
- `/speckit-implement` 會讀勾選狀態當作門檻，但不會改動勾選
- 有發現可以直接寫在項目後面
