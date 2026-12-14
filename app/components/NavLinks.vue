<script setup lang="ts">
// FR-2、FR-4；contracts §2
defineProps<{ vertical?: boolean }>()
const emit = defineEmits<{ navigate: [] }>()

const { t } = useI18n()
const localePath = useLocalePath()
const links = useNavState()

const ariaCurrent = (state: NavState) =>
  state === "page" ? "page" : state === "section" ? "true" : undefined
</script>

<template>
  <ul :class="vertical ? 'flex flex-col gap-4' : 'flex items-center gap-6'">
    <li v-for="link in links" :key="link.key">
      <NuxtLink v-slot="{ href, navigate }" :to="localePath(link.path)" custom>
        <a
          :href="href ?? undefined"
          :aria-current="ariaCurrent(link.state)"
          :data-active="link.state ? '' : undefined"
          class="text-text-secondary no-underline hover:text-text data-active:text-accent data-active:font-medium"
          @click="
            (e) => {
              navigate(e)
              emit('navigate')
            }
          "
        >
          {{ t(link.labelKey) }}
        </a>
      </NuxtLink>
    </li>
  </ul>
</template>
