import talks from "#talks"

/** 取得 data/talks.yml 的演講與分享（已依日期新到舊排序） */
export function useTalks() {
  return { items: sortTalks(talks), ...useSiteLang() }
}
