import resume from "#resume"

export function useWriting() {
  return { items: resume.writing ?? [], ...useSiteLang() }
}
