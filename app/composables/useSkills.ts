import skills from "#skills"
import type { Localized } from "../../modules/profile-schema"

/** 取得 data/skills.yml 的技術專長；text() 把「字串或 { zh, en }」轉成目前語系的文字 */
export function useSkills() {
  const site = useSiteLang()
  const text = (v: string | Localized) => (typeof v === "string" ? v : site.pick(v))
  return { skills, text, ...site }
}
