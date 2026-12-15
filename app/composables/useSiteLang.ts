import type { Localized } from "../../modules/profile-schema"

/** 目前是中文還是英文（zh／en），以及從 { zh, en } 資料中取出目前語系文字的 pick() */
export function useSiteLang() {
  const { locale } = useI18n()
  const lang = computed<"zh" | "en">(() => (locale.value === "en" ? "en" : "zh"))
  const pick = (v: Localized) => v[lang.value]
  return { lang, pick }
}
