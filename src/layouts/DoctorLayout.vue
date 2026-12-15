<template>
  <div class="doctor-shell min-h-screen text-slate-900" :dir="dir">
    <header class="sticky top-0 z-20 border-b border-medical/15 bg-white/95 backdrop-blur">
      <div class="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-medical text-sm font-black text-white">
            ح
          </div>
          <div class="min-w-0">
            <p class="truncate text-xs font-black tracking-[0.2em] text-medical">HAJIZ</p>
            <p class="truncate text-sm font-bold text-slate-800">{{ t('doctor.portal') }}</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="rounded-xl bg-medical-soft px-3 py-1.5 text-xs font-black text-medical" @click="toggleLocale">
            {{ locale === 'ar' ? 'EN' : 'AR' }}
          </button>
          <button type="button" class="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-black text-slate-600 hover:bg-slate-50" @click="onLogout">
            {{ t('nav.logout') }}
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-5xl flex-1 px-4 py-6">
      <RouterView />
    </main>

    <div class="bg-medical">
      <DoctorPortalFooter />
    </div>
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router'
import DoctorPortalFooter from '@/components/doctor/DoctorPortalFooter.vue'
import { useDoctorAuthStore } from '@/stores/doctorAuth'
import { useI18n } from '@/composables/useI18n'

const doctorAuth = useDoctorAuthStore()
const { t, dir, locale, toggleLocale } = useI18n()

async function onLogout() {
  await doctorAuth.logout()
}
</script>
