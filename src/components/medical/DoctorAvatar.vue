<template>
  <span
    class="inline-flex shrink-0 overflow-hidden rounded-full bg-brand-light ring-1 ring-brand/15"
    :class="sizeClass"
  >
    <img
      v-if="src && !failed"
      :src="src"
      :alt="alt"
      class="h-full w-full object-cover"
      referrerpolicy="no-referrer"
      @error="failed = true"
    />
    <span v-else class="flex h-full w-full items-center justify-center font-black text-brand" :class="textClass">
      {{ initials }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { doctorInitials } from '@/utils/medicalDoctors'
import { resolveMediaUrl } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    photoUrl?: string | null
    name?: string
    size?: 'sm' | 'lg'
  }>(),
  { photoUrl: null, name: '', size: 'sm' },
)

const failed = ref(false)
const src = computed(() => (props.photoUrl ? resolveMediaUrl(props.photoUrl) : ''))
const alt = computed(() => props.name || '')
const initials = computed(() => doctorInitials(props.name || ''))
const sizeClass = computed(() => (props.size === 'lg' ? 'h-20 w-20' : 'h-10 w-10'))
const textClass = computed(() => (props.size === 'lg' ? 'text-lg' : 'text-xs'))

watch(
  () => props.photoUrl,
  () => {
    failed.value = false
  },
)
</script>
