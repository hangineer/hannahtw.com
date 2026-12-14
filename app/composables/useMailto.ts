import profile from "#profile"
import type { Profile } from "../../modules/profile-schema"

/** contracts §5：收件人固定為 data-model.md 的 Profile.email */
export function useMailto() {
  return (subject?: string) => buildMailto((profile as Profile).email, subject)
}
