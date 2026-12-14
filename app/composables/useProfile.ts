import profile from "#profile"
import type { Localized, Profile } from "../../modules/profile-schema"

/** 讀取 data/profile.yml，並依目前語系取出 { zh, en } 欄位 */
export function useProfile() {
  const { locale } = useI18n()
  const lang = computed<"zh" | "en">(() => (locale.value === "en" ? "en" : "zh"))
  const pick = (v: Localized) => v[lang.value]
  return { profile: profile as Profile, pick, lang }
}
