// 每次呼叫都會在瀏覽器觸發一個 hannahtw:track 事件，讓測試可以確認事件有送、內容正確。
// 這個事件只在瀏覽器內部，不會送到任何伺服器，也不含個資。

type Props = Record<string, string>
type Capture = (event: string, props?: Props) => void

// 以下只在瀏覽器使用（track 在伺服器端直接結束）。
/** PostHog 載入後的送出函式；undefined＝還沒載入或沒有 PostHog */
let capture: Capture | undefined
/** PostHog 載入中先排隊的事件；undefined＝不排隊（沒有金鑰或載入失敗） */
let pendingEvents: [string, Props?][] | undefined

function captureSafely(send: Capture, event: string, props?: Props) {
  try {
    send(event, props)
  } catch {
    // spec FR-10a：分析失敗不影響網站
  }
}

/** 有 PostHog 金鑰時呼叫：PostHog 載入前的事件先排隊 */
export function startQueueingEvents() {
  if (!capture) pendingEvents ??= []
}

/** PostHog 載入完成：送出排隊的事件，之後直接送 */
export function connectAnalytics(send: Capture) {
  const queued = pendingEvents ?? []
  capture = send
  pendingEvents = undefined
  for (const [event, props] of queued) captureSafely(send, event, props)
}

/** PostHog 載入失敗：丟掉排隊的事件，之後不再排隊 */
export function disconnectAnalytics() {
  capture = undefined
  pendingEvents = undefined
}

export function useAnalytics() {
  function track(event: string, props?: Props): void {
    if (import.meta.server) return
    window.dispatchEvent(new CustomEvent("hannahtw:track", { detail: { event, props } }))
    if (capture) captureSafely(capture, event, props)
    else pendingEvents?.push([event, props])
  }
  return { track }
}
