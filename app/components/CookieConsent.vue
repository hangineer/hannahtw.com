<template>
  <!-- 顯示與否由 <html data-consent-banner="show"> 控制（research R8），所以 section 預設 hidden -->
  <section
    ref="bannerEl"
    role="region"
    :aria-label="t('consent.label')"
    data-print-hide
    data-testid="cookie-consent"
    class="fixed inset-x-0 bottom-0 z-40 hidden border-t border-border bg-surface [html[data-consent-banner=show]_&]:block"
  >
    <div class="mx-auto flex max-w-5xl flex-col gap-3 p-4 md:flex-row md:items-center md:gap-6">
      <p class="flex-1 text-small text-text-secondary">
        {{ t("consent.message") }}
        <NuxtLinkLocale to="/privacy">{{ t("footer.privacy") }}</NuxtLinkLocale>
      </p>
      <div class="flex gap-3">
        <button
          type="button"
          class="min-w-24 rounded border border-accent px-4 py-2 text-small font-medium text-accent hover:bg-accent-subtle"
          @click="saveAndClose(deny)"
        >
          {{ t("consent.decline") }}
        </button>
        <button
          ref="acceptButton"
          type="button"
          class="min-w-24 rounded border border-accent px-4 py-2 text-small font-medium text-accent hover:bg-accent-subtle"
          @click="saveAndClose(grant)"
        >
          {{ t("consent.accept") }}
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { shouldShowBanner } from "../utils/consent"

const { t } = useI18n()
const { consent, isBannerReopened, grant, deny } = useConsent()

const hasGpc = ref<boolean>()
const bannerEl = ref<HTMLElement>()

let observer: ResizeObserver | undefined
onMounted(() => {
  hasGpc.value =
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  const el = bannerEl.value!
  observer = new ResizeObserver(() =>
    document.documentElement.style.setProperty("--consent-height", `${el.offsetHeight}px`),
  )
  observer.observe(el)
})

onBeforeUnmount(() => observer?.disconnect())

watchEffect(() => {
  if (hasGpc.value === undefined) return
  const html = document.documentElement
  if (shouldShowBanner(consent.value, hasGpc.value, isBannerReopened.value))
    html.setAttribute("data-consent-banner", "show")
  else html.removeAttribute("data-consent-banner")
})

const acceptButton = ref<HTMLButtonElement>()
let openedFrom: HTMLElement | null = null
watch(isBannerReopened, async (isReopened) => {
  if (!isReopened) return
  openedFrom = document.activeElement as HTMLElement | null
  await nextTick()
  acceptButton.value?.focus()
})

function saveAndClose(save: () => void) {
  const focusBack = isBannerReopened.value ? openedFrom : null
  save()
  focusBack?.focus()
  openedFrom = null
}
</script>
