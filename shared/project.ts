// 作品的固定清單（005 FR-2、FR-8）。網頁、schema、建置檢查共用。

/** 作品類別代號，顯示名稱在 locales/*.json 的 projects.category.<id> */
export const PROJECT_CATEGORIES = ["work", "oss", "community", "design"] as const
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number]

/** 作品內文必須依序有的 4 個 H2（005 FR-8、research R6） */
export const PROJECT_SECTIONS = {
  zh: ["背景", "我的角色", "技術挑戰與解法", "成果"],
  en: ["Background", "My Role", "Challenges & Solutions", "Outcome"],
} as const satisfies Record<"zh" | "en", readonly string[]>
