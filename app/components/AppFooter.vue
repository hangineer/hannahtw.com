<template>
  <div class="border-t border-border">
    <section
      id="contact"
      class="mx-auto flex max-w-5xl flex-col gap-3 px-4 pt-10 pb-6"
      aria-labelledby="contact-heading"
    >
      <h2 id="contact-heading" class="text-body font-medium">{{ t("footer.invite") }}</h2>
      <div class="flex items-center gap-2">
        <a
          :href="mailto()"
          class="ph-sensitive rounded p-2 text-text-secondary hover:text-text"
          :aria-label="t('footer.email', { email: profile.email })"
          :title="profile.email"
          @click="track('email_click', { source: 'footer' })"
        >
          <IconMail aria-hidden="true" class="size-6" />
        </a>
        <ExternalLink
          v-for="s in social"
          :key="s.type"
          :href="s.url"
          class="rounded p-2 text-text-secondary hover:text-text"
          :aria-label="t(`footer.social.${s.type}`)"
          :title="s.type === 'linkedin' ? 'LinkedIn' : 'GitHub'"
        >
          <IconLinkedin v-if="s.type === 'linkedin'" aria-hidden="true" class="size-6" />
          <IconGithub v-else aria-hidden="true" class="size-6" />
        </ExternalLink>
      </div>
    </section>

    <div
      class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-10 text-caption text-text-muted"
    >
      <span>{{ t("footer.copyright", { year, name: pick(profile.name) }) }}</span>
      <NuxtLinkLocale to="/privacy" class="text-text-muted">{{
        t("footer.privacy")
      }}</NuxtLinkLocale>
      <button type="button" class="text-text-muted underline" @click="reopenBanner()">
        {{ t("footer.cookieSettings") }}
      </button>
      <i18n-t v-if="label && datetime" keypath="footer.lastUpdated" tag="span" scope="global">
        <template #date>
          <time :datetime="datetime">{{ label }}</time>
        </template>
      </i18n-t>
    </div>
  </div>
</template>

<script setup lang="ts">
import IconMail from "~icons/material-symbols/mail-outline"
import IconGithub from "~icons/simple-icons/github"
import IconLinkedin from "~icons/simple-icons/linkedin"

const { t } = useI18n()
const { profile, pick } = useProfile()
const mailto = useMailto()
const { track } = useAnalytics()
const { reopenBanner } = useConsent()
const { label, datetime } = useLastUpdated()

const year = new Date().getFullYear()
const social = computed(() => profile.social)
</script>
