<template>
  <section :id="anchor" aria-labelledby="services-title" class="mx-auto max-w-5xl px-4 py-12">
    <div class="flex items-baseline justify-between gap-4">
      <h2 id="services-title" class="text-h3 leading-heading font-bold tracking-heading">
        <component :is="anchor ? 'a' : 'span'" :href="anchor ? `#${anchor}` : undefined">{{
          t(titleKey)
        }}</component>
      </h2>
      <a v-if="contactLink" href="#contact" class="shrink-0 text-small">{{
        t("home.services.contact")
      }}</a>
    </div>
    <p v-if="subtitleKey" class="mt-2 text-text-secondary">{{ t(subtitleKey) }}</p>
    <ul class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <ServiceCard
        v-for="s in services"
        :key="s.id"
        :service="s"
        @open="(button) => show(s, button)"
      />
    </ul>
    <!-- 區塊 hydrate 完（onMounted）就開始下載視窗元件，不等點擊（research R11） -->
    <LazyServiceDialog
      v-if="loaded"
      v-model:open="open"
      :service="selected"
      :source="source"
      :return-focus="trigger"
    />
  </section>
</template>

<script setup lang="ts">
// 服務卡片區塊：一張卡片 + 一個共用的服務視窗，點到哪張就顯示哪張的內容。
// 頁面用 <LazyServicesSection hydrate-on-visible> 放進來：卡片在靜態 HTML 就有，
// 捲到這個區塊才 hydrate 並預先下載視窗，首屏 JS 不變、點擊時資源已就緒（research R11）。
import type { Service } from "../../modules/site-data"

withDefaults(
  defineProps<{
    source: "home" | "about"
    titleKey?: string
    subtitleKey?: string
    contactLink?: boolean
    anchor?: string
  }>(),
  {
    titleKey: "home.services.title",
    subtitleKey: undefined,
    contactLink: true,
    anchor: undefined,
  },
)
const { t } = useI18n()
const { services } = useServices()

const selected = ref<Service>()
// 開視窗的卡片按鈕，關閉後焦點回到這裡（FR-15b）
const trigger = shallowRef<HTMLElement>()
const open = ref(false)
const loaded = ref(false)

onMounted(() => {
  loaded.value = true
})

function show(s: Service, button: HTMLElement) {
  trigger.value = button
  selected.value = s
  open.value = true
}
</script>
