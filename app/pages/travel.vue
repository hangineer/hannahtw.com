<script setup lang="ts">
// 規格見 specs/009-travel/spec.md；結構見 contracts/ui-contract.md §1
definePageMeta({ contentSources: ["data/travel.yml"] })

const { t } = useI18n()
const { places } = useTravel()

useHead({ title: () => t("travel.title") })
useSeoMeta({ description: () => t("travel.description") })
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-12">
    <h1 class="text-h1 leading-heading font-bold tracking-heading">
      {{ t("travel.title") }}
    </h1>
    <TravelFootprint :places="places" />
  </div>
</template>
