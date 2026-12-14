import lastUpdatedMap from "#last-updated"

declare module "#app" {
  interface PageMeta {
    /** 這一頁依賴的 content/、data/ 檔案；{locale} 會換成 zh 或 en（data-model.md「頁面內容來源」） */
    contentSources?: string[]
  }
}

/** 目前頁面內容的最後更新日期；沒有宣告來源的頁面回傳 null（FR-8a） */
export function useLastUpdated() {
  const route = useRoute()
  const { locale } = useI18n()
  const lang = computed<Lang>(() => (locale.value === "en" ? "en" : "zh"))

  const date = computed(() =>
    latestUpdate(route.meta.contentSources, lang.value, lastUpdatedMap as LastUpdatedMap),
  )
  const label = computed(() => (date.value ? formatLastUpdated(date.value, lang.value) : null))
  const datetime = computed(() => (date.value ? isoDay(date.value) : null))

  return { date, label, datetime }
}
