import now from "#now"

/** 取得 data/now.yml 的近況資料，以及依目前語系取中文或英文的 pick() */
export function useNow() {
  return { items: now, ...useSiteLang() }
}
