/** 導覽連結與各自的目前位置狀態（research R4、contracts §2） */
export function useNavState() {
  const route = useRoute()
  return computed(() =>
    NAV_LINKS.map((link) => ({ ...link, state: navStateFor(route.path, link.path) })),
  )
}
