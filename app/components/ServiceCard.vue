<template>
  <li
    class="card relative flex flex-col gap-2 rounded-lg border border-border bg-surface p-5 text-text"
  >
    <svg aria-hidden="true" width="28" height="28" class="text-accent">
      <use :href="`/icons/services.svg#${service.icon}`" />
    </svg>
    <h3 :id="titleId" class="text-h4 leading-heading font-medium">
      {{ pick(service.title) }}
    </h3>
    <p :id="descId" class="text-small text-text-secondary">{{ pick(service.description) }}</p>

    <button
      type="button"
      aria-haspopup="dialog"
      :aria-labelledby="titleId"
      :aria-describedby="descId"
      :data-service-id="service.id"
      class="absolute inset-0 cursor-pointer rounded-lg"
      @click="emit('open', $event.currentTarget as HTMLElement)"
    />
  </li>
</template>

<script setup lang="ts">
// 一張服務卡片。整張卡片都能點，點了打開服務視窗（ServiceDialog），
import type { Service } from "../../modules/site-data"

const props = defineProps<{ service: Service }>()
const emit = defineEmits<{ open: [button: HTMLElement] }>()

const { pick } = useSiteLang()
const titleId = computed(() => `service-${props.service.id}-title`)
const descId = computed(() => `service-${props.service.id}-desc`)
</script>

<style scoped>
.card:hover {
  border-color: var(--color-accent);
  background-color: var(--color-raised);
}
</style>
