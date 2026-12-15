<template>
  <footer class="border-t border-white/10 px-4 py-4 text-center">
    <p class="text-xs font-bold tracking-wide text-white/80">{{ PRODUCT_NAME }} · {{ PRODUCT_NAME_AR }}</p>
    <p class="mt-1 text-[11px] text-white/55">{{ copyright }}</p>
  </footer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { copyrightFor, PRODUCT_NAME, PRODUCT_NAME_AR } from '@/content/branding'
import { useI18n } from '@/composables/useI18n'

const { locale } = useI18n()
const copyright = computed(() => copyrightFor(locale.value))
</script>
