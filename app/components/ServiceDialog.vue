<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="service-overlay fixed inset-0 z-40 bg-bg/80" />
      <DialogContent
        v-if="service"
        data-testid="service-dialog"
        :data-service-id="service.id"
        class="service-dialog fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-xl border border-border bg-surface text-text md:inset-x-auto md:bottom-auto md:top-1/2 md:left-1/2 md:max-h-[85dvh] md:w-[calc(100%-2rem)] md:max-w-lg md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl"
        @close-auto-focus="onCloseAutoFocus"
      >
        <!-- 標題列：不捲動 -->
        <div class="flex items-start gap-3 p-5 pb-3">
          <svg aria-hidden="true" width="28" height="28" class="mt-1 shrink-0 text-accent">
            <use :href="`/icons/services.svg#${service.icon}`" />
          </svg>
          <DialogTitle class="flex-1 text-h3 leading-heading font-bold">
            {{ pick(service.title) }}
          </DialogTitle>
          <DialogClose :aria-label="t('services.dialog.close')" class="rounded p-1 text-text">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </DialogClose>
        </div>

        <!-- 內容區：只有這裡捲動（FR-15a） -->
        <div data-testid="service-body" class="min-h-0 flex-1 overflow-y-auto px-5">
          <DialogDescription data-part="description" class="text-text-secondary">
            {{ pick(service.description) }}
          </DialogDescription>

          <div data-part="details" class="mt-5">
            <h3 class="text-body font-medium">{{ t("services.dialog.details") }}</h3>
            <ul data-testid="service-details" class="mt-2 list-disc space-y-1 pl-5 text-small">
              <li v-for="(d, i) in service.details" :key="i">{{ pick(d) }}</li>
            </ul>
          </div>

          <div v-if="service.proofs?.length" data-part="proofs" class="mt-5">
            <h3 class="text-body font-medium">{{ t("services.dialog.proofs") }}</h3>
            <ul data-testid="service-proofs" class="mt-2 list-disc space-y-1 pl-5 text-small">
              <li v-for="(p, i) in service.proofs" :key="i">
                <ExternalLink v-if="p.url" :href="p.url">
                  {{ pick(p.text) }}<span class="sr-only">{{ t("common.newTab") }}</span>
                </ExternalLink>
                <template v-else>{{ pick(p.text) }}</template>
              </li>
            </ul>
          </div>
        </div>

        <!-- 聯絡按鈕：固定在底部；點了視窗不關（FR-15b） -->
        <div data-part="cta" class="p-5 pt-4">
          <component
            :is="isUrl ? ExternalLink : 'a'"
            data-testid="service-cta"
            :href="href"
            class="ph-sensitive block rounded-lg bg-accent px-4 py-3 text-center font-medium text-on-accent no-underline hover:bg-accent-hover"
            @click="onContact"
          >
            {{ t(isUrl ? "services.dialog.form" : "services.dialog.email") }}
            <span v-if="isUrl" class="sr-only">{{ t("common.newTab") }}</span>
          </component>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
// 服務視窗（specs/002-home FR-15～FR-15b、contracts §4「服務視窗」）。
// 手機是從底部滑上來的抽屜，桌機是畫面中央的視窗；同一個 Reka Dialog，只換樣式。
// 焦點陷阱、Esc／點背景關閉、關閉後焦點回到卡片、背景不能捲動，都是 Reka 的預設行為。
// 聯絡按鈕加 ph-sensitive：寫信按鈕的網址含 Email（008 contracts §5）。
import profile from "#profile"
import type { Service } from "../../modules/site-data"
import { serviceHref } from "../utils/service"

const props = defineProps<{
  service: Service | undefined
  source: "home" | "about"
  /** 關閉後要回到的元素（開視窗的卡片） */
  returnFocus?: HTMLElement
}>()
const open = defineModel<boolean>("open", { default: false })

const { t } = useI18n()
const { lang, pick } = useSiteLang()
const { track } = useAnalytics()
const ExternalLink = resolveComponent("ExternalLink")

const isUrl = computed(() => props.service?.action === "url")
const href = computed(() =>
  props.service ? serviceHref(props.service, lang.value, profile.email) : undefined,
)

watch(
  open,
  (v) => {
    if (v && props.service) track("service_open", { source: props.source, topic: props.service.id })
  },
  { immediate: true },
)

// 卡片不是 DialogTrigger，Reka 會把焦點還給「開啟時正在聚焦的元素」；
// Safari 用滑鼠點按鈕時按鈕不會取得焦點，那個元素就是 <body>。所以自己把焦點放回卡片。
function onCloseAutoFocus(event: Event) {
  if (!props.returnFocus?.isConnected) return
  event.preventDefault()
  props.returnFocus.focus()
}

function onContact() {
  if (!props.service) return
  if (isUrl.value) track("career_form_click", { source: props.source })
  else track("email_click", { source: "service_card", topic: props.service.id })
}
</script>

<style>
/* 開啟 200ms、關閉 150ms；系統開啟減少動態時不動（FR-15、research R13） */
@media (prefers-reduced-motion: no-preference) {
  .service-overlay[data-state="open"] {
    animation: service-fade-in 200ms ease-out;
  }
  .service-overlay[data-state="closed"] {
    animation: service-fade-out 150ms ease-in;
  }
  .service-dialog[data-state="open"] {
    animation: service-slide-in 200ms ease-out;
  }
  .service-dialog[data-state="closed"] {
    animation: service-slide-out 150ms ease-in;
  }
  @media (min-width: 768px) {
    .service-dialog[data-state="open"] {
      animation-name: service-fade-in;
    }
    .service-dialog[data-state="closed"] {
      animation-name: service-fade-out;
    }
  }
}
@keyframes service-fade-in {
  from {
    opacity: 0;
  }
}
@keyframes service-fade-out {
  to {
    opacity: 0;
  }
}
@keyframes service-slide-in {
  from {
    transform: translateY(100%);
  }
}
@keyframes service-slide-out {
  to {
    transform: translateY(100%);
  }
}
</style>
