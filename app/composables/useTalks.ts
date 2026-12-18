import talks from "#talks"

/** 取得 data/talks.yml 的內外部演講（已依日期新到舊排序） */
export function useTalks() {
  return { items: sortTalks(talks), ...useSiteLang() }
}
