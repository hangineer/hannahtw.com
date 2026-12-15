import type { Service } from "../../modules/site-data"
import { buildMailto } from "./mailto"

/** 服務卡片的連結：寫信卡片產生 mailto 網址，主旨用目前語系的卡片名稱；表單卡片直接用表單網址 */
export function serviceHref(service: Service, lang: "zh" | "en", email: string): string {
  return service.action === "url" ? service.url! : buildMailto(email, service.title[lang])
}
