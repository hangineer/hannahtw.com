/** 產生 mailto 網址；主旨經 encodeURIComponent（docs/tech-spec.md「mailto 連結」） */
export function buildMailto(email: string, subject?: string): string {
  return subject ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : `mailto:${email}`
}
