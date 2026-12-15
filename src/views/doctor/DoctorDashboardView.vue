<template>
  <div class="space-y-6">
    <div class="rounded-2xl border border-medical/15 bg-white p-6 shadow-card">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p class="text-xs font-black tracking-wide text-medical">{{ t('doctor.portal') }}</p>
          <h1 class="mt-1 text-2xl font-black text-slate-900">{{ headerName }}</h1>
          <p class="mt-1 text-sm text-slate-500">
            {{ headerClinic }}
            <span v-if="headerSpecialty"> · {{ headerSpecialty }}</span>
          </p>
        </div>
        <span class="rounded-xl bg-medical-soft px-3 py-1.5 text-xs font-black text-medical">
          {{ t('doctor.myAppointments') }}
        </span>
      </div>
    </div>

    <p v-if="isStubSession" class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900">
      {{ t('doctor.stubDashboard') }}
    </p>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div v-for="card in countCards" :key="card.key" class="rounded-2xl border border-slate-100 bg-white p-4 shadow-card">
        <p class="text-xs font-bold text-slate-500">{{ card.label }}</p>
        <p class="mt-2 text-2xl font-black text-medical">{{ card.value }}</p>
      </div>
    </div>

    <div class="rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-black text-slate-900">{{ t('doctor.appointmentsHeading') }}</h2>
        <button
          type="button"
          class="rounded-xl bg-medical-accent/15 px-3 py-1.5 text-xs font-black text-medical-accent disabled:opacity-50"
          :disabled="loading"
          @click="load"
        >
          {{ t('common.refresh') }}
        </button>
      </div>

      <div v-if="loading" class="py-12 text-center text-sm font-bold text-slate-400">{{ t('common.loading') }}</div>
      <p v-else-if="!rows.length" class="mt-6 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        {{ t('doctor.noAppointments') }}
      </p>
      <ul v-else class="mt-4 divide-y divide-slate-100">
        <li v-for="row in rows" :key="row.id" class="flex flex-wrap items-center justify-between gap-3 py-3">
          <div class="min-w-0">
            <p class="font-bold text-slate-900">{{ row.patientName || '—' }}</p>
            <p class="text-xs text-slate-500">{{ formatWhen(row.appointmentAt) }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded-lg bg-medical-soft px-2.5 py-1 text-xs font-bold text-medical">
              {{ row.statusLabel || row.status }}
            </span>
            <RouterLink
              :to="`/doctor/appointments/${row.id}`"
              class="rounded-xl bg-medical px-3 py-1.5 text-xs font-black text-white hover:bg-medical-dark"
            >
              {{ t('doctor.openConsultation') }}
            </RouterLink>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import {
  getDoctorAppointments,
  getDoctorDashboardCountsApi,
  getDoctorMe,
  toAppointmentRow,
  type DoctorAppointmentRow,
  type DoctorDashboardCounts,
  type DoctorMeDto,
} from '@/api/doctorPortal'
import { useDoctorAuthStore } from '@/stores/doctorAuth'
import { useI18n } from '@/composables/useI18n'
import { apiMessage } from '@/utils/error'

const toast = useToast()
const doctorAuth = useDoctorAuthStore()
const { session, isStubSession } = storeToRefs(doctorAuth)
const { t, locale } = useI18n()

const loading = ref(false)
const rows = ref<DoctorAppointmentRow[]>([])
const me = ref<DoctorMeDto | null>(null)
const counts = ref<DoctorDashboardCounts>({ today: 0, pending: 0, inProgress: 0, completed: 0 })

const headerName = computed(() => me.value?.doctorName || session.value?.doctorName || '—')
const headerClinic = computed(() => me.value?.clinicName || session.value?.clinicName || '—')
const headerSpecialty = computed(() => {
  const fromMe = me.value?.specialtyNamesAr?.filter(Boolean).join('، ')
  if (fromMe) return fromMe
  const fromSession = session.value?.specialtyNamesAr?.filter(Boolean).join('، ')
  return fromSession || session.value?.specialtyName || ''
})

const countCards = computed(() => [
  { key: 'today', label: t('doctor.countToday'), value: counts.value.today },
  { key: 'pending', label: t('doctor.countPending'), value: counts.value.pending },
  { key: 'progress', label: t('doctor.countInProgress'), value: counts.value.inProgress },
  { key: 'done', label: t('doctor.countCompleted'), value: counts.value.completed },
])

function formatWhen(value?: string) {
  if (!value) return '—'
  try {
    return new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar-IQ' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}

async function load() {
  loading.value = true
  try {
    const [meRes, dashRes, apptRes] = await Promise.all([
      getDoctorMe(),
      getDoctorDashboardCountsApi(),
      getDoctorAppointments(1, 50),
    ])
    me.value = meRes
    counts.value = dashRes
    rows.value = apptRes.items.map(toAppointmentRow)
  } catch (e) {
    toast.error(apiMessage(e, t('common.error')))
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
