<script setup lang="ts">
// 大頭照上方的對話泡泡，輪流顯示最近在讀、去了、學的東西。
// 每 4 秒換一筆；滑鼠移上去或用鍵盤 Tab 到泡泡時暫停，方便看完。
// 系統設定「減少動態效果」或只有 1 筆時不輪播，停在第一筆。
// data-* 屬性是給測試看目前狀態用的（第幾筆、有沒有在輪播）。
import type { NowItem, NowType } from "../../modules/site-data"

const props = defineProps<{ items: NowItem[] }>()

const INTERVAL = 4000
const EMOJI: Record<NowType, string> = { reading: "📖", travel: "✈️", learning: "🌱" }

const { t } = useI18n()
const { pick } = useSiteLang()

const index = ref(0)
const hydrated = ref(false)
const paused = ref(false)
const reducedMotion = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

const current = computed(() => props.items[index.value % props.items.length])
const rotating = computed(() => hydrated.value && props.items.length > 1 && !reducedMotion.value)

function stop() {
  clearInterval(timer)
  timer = undefined
}
function start() {
  stop()
  if (!rotating.value || paused.value) return
  timer = setInterval(() => {
    index.value = (index.value + 1) % props.items.length
  }, INTERVAL)
}
function pause() {
  paused.value = true
  stop()
}
function resume() {
  paused.value = false
  start()
}

let media: MediaQueryList | undefined
function onMotionChange() {
  reducedMotion.value = !!media?.matches
  if (reducedMotion.value) index.value = 0
  start()
}

onMounted(() => {
  media = window.matchMedia("(prefers-reduced-motion: reduce)")
  reducedMotion.value = media.matches
  media.addEventListener("change", onMotionChange)
  hydrated.value = true
  start()
})
onBeforeUnmount(() => {
  stop()
  media?.removeEventListener("change", onMotionChange)
})
</script>

<template>
  <div
    v-if="current"
    data-testid="status-bubble"
    role="group"
    tabindex="0"
    :aria-label="t('home.now.label')"
    :data-count="items.length"
    :data-index="index"
    :data-hydrated="hydrated"
    :data-rotating="rotating"
    :data-paused="paused"
    class="bubble"
    @mouseenter="pause"
    @mouseleave="resume"
    @focusin="pause"
    @focusout="resume"
  >
    <span aria-hidden="true" class="shrink-0">{{ EMOJI[current.type] }}</span>
    <p aria-live="polite" aria-atomic="true" class="min-w-0 truncate">
      <span :key="index" class="bubble-text">{{
        t(`home.now.${current.type}`, { text: pick(current.text) })
      }}</span>
    </p>
  </div>
</template>

<style scoped>
/* 固定在左上角、高度固定：換字時泡泡變寬變窄，也不會把下面的內容推來推去 */
.bubble {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  height: 2.5rem;
  max-width: min(20rem, calc(100vw - 2rem));
  padding: 0 0.875rem;
  border: 1px solid var(--color-border);
  border-radius: 1.25rem;
  background-color: var(--color-raised);
  color: var(--color-text);
  font-size: var(--text-small);
  line-height: var(--text-small--line-height);
  white-space: nowrap;
}
/* 對話泡泡的小尾巴，指向下方的大頭照 */
.bubble::after {
  content: "";
  position: absolute;
  left: 1.75rem;
  bottom: -0.4rem;
  width: 0.75rem;
  height: 0.75rem;
  background-color: var(--color-raised);
  border-right: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
  transform: rotate(45deg);
}
@media (prefers-reduced-motion: no-preference) {
  .bubble-text {
    animation: bubble-fade 300ms ease-out;
  }
}
@keyframes bubble-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
