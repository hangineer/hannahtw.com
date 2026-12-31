# 資料模型：006 經歷

> **已被 003 取代（2026-12-30）**，見 [006 spec](spec.md) 開頭說明。

所有欄位都在 `data/resume.yml`，由 site-data 模組的 `validateResume()` 在建置時檢查（research R1）。任何錯誤都讓建置失敗，訊息格式同 003，例如：

- `data/resume.yml work[1].start：2023-13 不是有效的 YYYY-MM`
- `data/resume.yml work[0].highlights：需要 2～5 點（目前 1 點）`

文字欄位一律是 `Localized`（`{ zh, en }`，兩個都要填、不可空白），同 002、003。網站不放 PDF，所以沒有任何 PDF 相關欄位。

## Resume（`data/resume.yml` 頂層）

| 欄位 | 型別 | 必填 | 規則 | 用途 |
|---|---|---|---|---|
| `years` | `number` | ✅ | 0 以上的整數（已存在，003 也檢查） | FR-1 總年資 |
| `title` | `Localized` | ✅ | 中文 ≤ 30 字、英文 ≤ 60 字元 | FR-1 期望職位 |
| `work` | `WorkItem[]` | ✅ | 至少 1 筆 | FR-3 |
| `writing` | `WritingItem[]` | | 已存在，格式見 003 data-model「Writing」；與 003 共用 | FR-4 |
| `certifications` | `CertificationItem[]` | | 沒有這個欄位等於 0 筆 | FR-5 |
| `volunteer` | `VolunteerItem[]` | | 沒有這個欄位等於 0 筆 | FR-5a |

- 姓名不在這裡，沿用 `data/profile.yml` 的 `name`。
- 內外部演講不在這裡，沿用 003 的 `data/talks.yml`（格式見 003 data-model「Talk」）。

## WorkItem（FR-3）

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `company` | `Localized` | ✅ | 中文 ≤ 30 字、英文 ≤ 60 字元 |
| `role` | `Localized` | ✅ | 中文 ≤ 30 字、英文 ≤ 60 字元 |
| `start` | `string` | ✅ | `YYYY-MM` |
| `end` | `string` | | `YYYY-MM`，不可早於 `start`；不填代表目前在職，顯示「至今」／「Present」 |
| `highlights` | `Localized[]` | ✅ | 2～5 點；每點中文 ≤ 80 字、英文 ≤ 200 字元 |

- 排序：`start` 新到舊；`start` 相同時沒有 `end` 的排前面（R3）。
- 內容要遵守憲章 VII：不寫內部系統名稱、架構細節、數據或程式碼。

## CertificationItem（FR-5）

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `name` | `Localized` | ✅ | 中文 ≤ 40 字、英文 ≤ 100 字元 |
| `issuer` | `Localized` | ✅ | 中文 ≤ 30 字、英文 ≤ 80 字元 |
| `date` | `string` | ✅ | `YYYY-MM`（取得年月） |
| `url` | `string` | | 以 `https://` 開頭（驗證連結） |

- 排序：`date` 新到舊。

## VolunteerItem（FR-5a）

| 欄位 | 型別 | 必填 | 規則 |
|---|---|---|---|
| `name` | `Localized` | ✅ | 活動或組織，例如 COSCUP；中文 ≤ 30 字、英文 ≤ 80 字元 |
| `role` | `Localized` | ✅ | 擔任職務，例如「議程組志工」；中文 ≤ 30 字、英文 ≤ 80 字元 |
| `years` | `number[]` | ✅ | 至少 1 個，每個 2000～2100 的整數，不可重複 |
| `note` | `Localized` | | 1 點說明；中文 ≤ 80 字、英文 ≤ 200 字元 |

- 排序：`max(years)` 新到舊；顯示時 `years` 由大到小，用「、」（英文 `, `）連接（R3）。

## 衍生值（`app/utils/resume.ts`、locales）

| 名稱 | 由來 | 例子 |
|---|---|---|
| 年資文字 | locales `resume.years`（帶 `{n}`，英文分單複數） | 「6 年經驗」、「6 years of experience」、「1 year of experience」 |
| 年月文字 | `formatYearMonth(ym, lang)` | `2023/04`、`Apr 2023` |

## 範例

```yaml
years: 6
title:
  zh: 前端工程師
  en: Frontend Engineer
work:
  - company: { zh: 某公司, en: Some Company }
    role: { zh: 前端工程師, en: Frontend Engineer }
    start: "2023-04"
    highlights:
      - { zh: 成果一, en: Highlight one }
      - { zh: 成果二, en: Highlight two }
certifications:
  - name: { zh: 某證照, en: Some Certificate }
    issuer: { zh: 某單位, en: Some Issuer }
    date: "2024-05"
volunteer:
  - name: { zh: COSCUP, en: COSCUP }
    role: { zh: 議程組志工, en: Program team volunteer }
    years: [2023, 2024]
writing: [...]   # 003 已定義，不變
```

`start`、`end`、`date` 建議加引號，一眼就看得出是文字；驗證只接受字串，不是字串的值（例如誤寫成 `2023`）會報錯。
