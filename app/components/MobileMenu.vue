<script setup lang="ts">
// FR-5；research R5：Esc、點遮罩關閉與焦點回復由 Reka UI Dialog 處理
const { t } = useI18n()
const open = ref(false)
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger :aria-label="t('nav.menu')" class="rounded p-2 text-text">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-40 bg-bg/80" />
      <DialogContent
        class="fixed inset-y-0 right-0 z-50 flex w-64 flex-col gap-6 border-l border-border bg-surface p-6"
      >
        <div class="flex items-center justify-between">
          <DialogTitle class="text-body font-medium">{{ t("nav.main") }}</DialogTitle>
          <DialogClose :aria-label="t('nav.close')" class="rounded p-1 text-text">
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
        <nav :aria-label="t('nav.main')">
          <NavLinks vertical @navigate="open = false" />
        </nav>
        <div class="mt-auto flex items-center gap-3">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
