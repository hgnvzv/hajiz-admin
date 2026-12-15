<template>
  <div class="doctor-shell relative min-h-screen overflow-hidden" :dir="dir">
    <div class="absolute inset-0 bg-gradient-to-br from-medical via-[#3a1268] to-[#1a0a2e]" />
    <div class="absolute -start-24 top-20 h-64 w-64 rounded-full bg-medical-accent/20 blur-3xl" />
    <div class="absolute -end-16 bottom-10 h-72 w-72 rounded-full bg-white/5 blur-3xl" />

    <div class="absolute end-4 top-4 z-10">
      <button type="button" class="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-black text-white" @click="toggleLocale">
        {{ locale === 'ar' ? 'EN' : 'AR' }}
      </button>
    </div>

    <div class="relative flex min-h-screen flex-col">
      <div class="flex flex-1 items-center justify-center px-4 py-10">
        <section class="w-full max-w-md">
          <div class="mb-8 text-center">
            <div class="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-white p-3 shadow-float">
              <img :src="officialLogo" alt="HAJIZ" class="h-full w-full object-contain" />
            </div>
            <p class="mt-5 text-xs font-black tracking-[0.3em] text-medical-accent">HAJIZ</p>
            <h1 class="mt-2 text-3xl font-black text-white">{{ t('doctor.loginTitle') }}</h1>
            <p class="mt-2 text-sm text-white/70">{{ t('doctor.loginSubtitle') }}</p>
          </div>

          <form class="rounded-2xl bg-white p-8 shadow-float" @submit.prevent="submit">
            <FormField :label="t('doctor.clinicPhone')" required>
              <div class="relative">
                <PhoneIcon class="absolute top-1/2 h-5 w-5 -translate-y-1/2 text-app-muted" :class="isRtl ? 'right-3' : 'left-3'" />
                <input
                  v-model="clinicPhone"
                  type="tel"
                  autocomplete="username"
                  class="doctor-input"
                  :class="isRtl ? 'pr-11' : 'pl-11'"
                  placeholder="07XXXXXXXXX"
                />
              </div>
            </FormField>

            <div class="mt-4">
              <FormField :label="t('doctor.pin')" required>
                <div class="relative">
                  <LockClosedIcon class="absolute top-1/2 h-5 w-5 -translate-y-1/2 text-app-muted" :class="isRtl ? 'right-3' : 'left-3'" />
                  <input
                    v-model="pin"
                    :type="showPin ? 'text' : 'password'"
                    inputmode="numeric"
                    autocomplete="current-password"
                    maxlength="8"
                    class="doctor-input"
                    :class="isRtl ? 'pr-11 pl-16' : 'pl-11 pr-16'"
                  />
                  <button
                    type="button"
                    class="absolute top-1/2 -translate-y-1/2 text-xs font-black text-medical"
                    :class="isRtl ? 'left-3' : 'right-3'"
                    @click="showPin = !showPin"
                  >
                    {{ showPin ? t('login.hide') : t('login.show') }}
                  </button>
                </div>
              </FormField>
            </div>

            <p v-if="stubBanner" class="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
              {{ t('doctor.stubBanner') }}
            </p>
            <p v-if="errorMsg" class="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{{ errorMsg }}</p>

            <button type="submit" :disabled="loading || !clinicPhone || !pin" class="doctor-btn mt-6 w-full py-3">
              {{ loading ? t('doctor.submitting') : t('doctor.submit') }}
            </button>
          </form>
        </section>
      </div>

      <DoctorPortalFooter />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { LockClosedIcon, PhoneIcon } from '@heroicons/vue/24/outline'
import FormField from '@/components/common/FormField.vue'
import DoctorPortalFooter from '@/components/doctor/DoctorPortalFooter.vue'
import { DOCTOR_LOGIN_USE_STUB } from '@/api/doctorPortal'
import { useDoctorAuthStore } from '@/stores/doctorAuth'
import { useI18n } from '@/composables/useI18n'
import { apiMessage } from '@/utils/error'
import officialLogo from '@/assets/images/logo .svg'

const router = useRouter()
const doctorAuth = useDoctorAuthStore()
const toast = useToast()
const { t, dir, isRtl, locale, toggleLocale } = useI18n()

const clinicPhone = ref('')
const pin = ref('')
const showPin = ref(false)
const loading = ref(false)
const errorMsg = ref('')
const stubBanner = DOCTOR_LOGIN_USE_STUB

async function submit() {
  errorMsg.value = ''
  loading.value = true
  try {
    await doctorAuth.login(clinicPhone.value.trim(), pin.value.trim())
    await router.push('/doctor/dashboard')
  } catch (e) {
    // Generic auth error — never hint owner vs doctor distinction
    errorMsg.value = apiMessage(e, t('doctor.loginFailed'))
    toast.error(errorMsg.value)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.doctor-input {
  @apply w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-app-text outline-none transition placeholder:text-slate-400 focus:border-medical focus:ring-2 focus:ring-medical/20;
}
.doctor-btn {
  @apply inline-flex items-center justify-center rounded-xl bg-medical px-4 py-2.5 text-sm font-bold text-white transition hover:bg-medical-dark focus:outline-none focus:ring-2 focus:ring-medical/30 disabled:cursor-not-allowed disabled:opacity-50;
}
</style>
