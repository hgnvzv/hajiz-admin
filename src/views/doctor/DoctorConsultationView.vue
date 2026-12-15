<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <RouterLink to="/doctor/dashboard" class="text-sm font-bold text-medical hover:underline">
        ← {{ t('doctor.backToDashboard') }}
      </RouterLink>
      <span
        v-if="appointment"
        class="rounded-xl px-3 py-1.5 text-xs font-black"
        :class="statusChipClass"
      >
        {{ appointment.status }}
      </span>
    </div>

    <div v-if="pageLoading" class="rounded-2xl border bg-white py-16 text-center text-sm font-bold text-slate-400">
      {{ t('common.loading') }}
    </div>

    <template v-else-if="appointment">
      <section class="rounded-2xl border border-medical/15 bg-white p-6 shadow-card">
        <p class="text-xs font-black tracking-wide text-medical">{{ t('doctor.consultation') }}</p>
        <h1 class="mt-1 text-2xl font-black text-slate-900">{{ appointment.customerName || '—' }}</h1>
        <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt class="text-slate-500">{{ t('doctor.appointmentAt') }}</dt>
            <dd class="font-bold">{{ formatWhen(appointment.bookedAt) }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">{{ t('common.phone') }}</dt>
            <dd class="font-bold">{{ appointment.customerPhone || '—' }}</dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-slate-500">{{ t('doctor.patientNotes') }}</dt>
            <dd class="font-bold">{{ appointment.customerNotes || '—' }}</dd>
          </div>
        </dl>

        <div class="mt-5 flex flex-wrap gap-2">
          <button
            v-if="canOpen"
            type="button"
            class="doctor-btn"
            :disabled="busy"
            @click="onOpen"
          >
            {{ t('doctor.startConsultation') }}
          </button>
          <button
            v-if="canComplete"
            type="button"
            class="doctor-btn-accent"
            :disabled="busy"
            @click="onComplete"
          >
            {{ t('doctor.completeConsultation') }}
          </button>
        </div>
      </section>

      <section v-if="history.length" class="rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
        <h2 class="text-lg font-black">{{ t('doctor.patientHistory') }}</h2>
        <ul class="mt-3 space-y-3">
          <li v-for="h in history" :key="h.id" class="rounded-xl bg-medical-soft/60 px-4 py-3 text-sm">
            <p class="font-bold text-medical">{{ formatWhen(h.visitedAtUtc) }} · {{ h.doctorName || '—' }}</p>
            <p class="mt-1 text-slate-700">{{ primaryDiagnosis(h) || h.chiefComplaint || h.clinicalNotes || '—' }}</p>
          </li>
        </ul>
      </section>

      <section v-if="canEdit" class="rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
        <h2 class="text-lg font-black">{{ t('doctor.consultationForm') }}</h2>
        <p class="mt-1 text-xs text-slate-500">{{ t('doctor.consultationFormHint') }}</p>

        <div class="mt-4 grid gap-4">
          <label class="block">
            <span class="label-field">{{ t('doctor.chiefComplaint') }}</span>
            <input v-model="form.chiefComplaint" class="doctor-input" />
          </label>
          <label class="block">
            <span class="label-field">{{ t('doctor.symptoms') }}</span>
            <textarea v-model="form.symptoms" rows="2" class="doctor-input" />
          </label>
          <label class="block">
            <span class="label-field">{{ t('doctor.clinicalNotes') }}</span>
            <textarea v-model="form.clinicalNotes" rows="3" class="doctor-input" />
          </label>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="block">
              <span class="label-field">{{ t('doctor.diagnosisCode') }}</span>
              <input v-model="form.diagnosisCode" class="doctor-input" placeholder="ICD (optional)" />
            </label>
            <label class="block sm:col-span-1">
              <span class="label-field">{{ t('doctor.diagnosis') }} *</span>
              <input v-model="form.diagnosisDescription" class="doctor-input" required />
            </label>
          </div>
          <label class="block">
            <span class="label-field">{{ t('doctor.treatmentNotes') }}</span>
            <textarea v-model="form.doctorInstructions" rows="2" class="doctor-input" :placeholder="t('doctor.treatmentPlaceholder')" />
          </label>
          <label class="block">
            <span class="label-field">{{ t('doctor.followUp') }}</span>
            <textarea v-model="form.followUpRecommendations" rows="2" class="doctor-input" />
          </label>
        </div>

        <div class="mt-5 flex flex-wrap gap-2">
          <button type="button" class="doctor-btn" :disabled="busy" @click="onSave">
            {{ t('doctor.saveConsultation') }}
          </button>
        </div>

        <div class="mt-6 border-t border-slate-100 pt-5">
          <h3 class="font-black text-slate-900">{{ t('doctor.attachments') }}</h3>
          <p v-if="!recordId" class="mt-2 text-xs text-slate-500">{{ t('doctor.attachmentsNeedSave') }}</p>
          <template v-else>
            <input
              type="file"
              class="mt-3 block w-full text-sm"
              :disabled="busy"
              @change="onFile"
            />
            <ul v-if="attachments.length" class="mt-3 space-y-2">
              <li
                v-for="a in attachments"
                :key="a.id"
                class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"
              >
                <span class="font-bold text-slate-800">{{ a.fileName }}</span>
                <span class="text-xs text-slate-500">{{ formatBytes(a.sizeBytes) }}</span>
              </li>
            </ul>
          </template>
        </div>
      </section>

      <section v-else-if="isCompletedStatus(appointment.status)" class="rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
        <h2 class="text-lg font-black">{{ t('doctor.completedReadonly') }}</h2>
        <dl v-if="record" class="mt-4 grid gap-3 text-sm">
          <div>
            <dt class="text-slate-500">{{ t('doctor.diagnosis') }}</dt>
            <dd class="font-bold">{{ primaryDiagnosis(record) || '—' }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">{{ t('doctor.clinicalNotes') }}</dt>
            <dd class="font-bold">{{ record.clinicalNotes || '—' }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">{{ t('doctor.treatmentNotes') }}</dt>
            <dd class="font-bold">{{ record.doctorInstructions || '—' }}</dd>
          </div>
        </dl>
      </section>
    </template>

    <p v-else class="rounded-2xl border bg-white p-10 text-center text-slate-500">{{ t('doctor.appointmentMissing') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import {
  completeConsultation,
  getConsultationRecordStubOrNull,
  getDoctorAppointment,
  getPatientHistory,
  isAcceptedStatus,
  isCompletedStatus,
  isInConsultationStatus,
  openConsultation,
  saveConsultation,
  uploadConsultationAttachment,
  type MedicalAppointmentDto,
  type MedicalRecordDto,
} from '@/api/doctorPortal'
import { useI18n } from '@/composables/useI18n'
import { apiMessage } from '@/utils/error'

const route = useRoute()
const toast = useToast()
const { t, locale } = useI18n()

const bookingId = computed(() => String(route.params.bookingId || ''))
const pageLoading = ref(true)
const busy = ref(false)
const appointment = ref<MedicalAppointmentDto | null>(null)
const history = ref<MedicalRecordDto[]>([])
const record = ref<MedicalRecordDto | null>(null)

const form = reactive({
  chiefComplaint: '',
  symptoms: '',
  clinicalNotes: '',
  diagnosisCode: '',
  diagnosisDescription: '',
  doctorInstructions: '',
  followUpRecommendations: '',
})

const recordId = computed(() => record.value?.id || '')
const attachments = computed(() => record.value?.attachments ?? [])
const canOpen = computed(() => appointment.value != null && isAcceptedStatus(appointment.value.status))
const canEdit = computed(() => appointment.value != null && isInConsultationStatus(appointment.value.status))
const canComplete = computed(() => canEdit.value)

const statusChipClass = computed(() => {
  const s = appointment.value?.status
  if (isInConsultationStatus(s)) return 'bg-medical-accent/15 text-medical-accent'
  if (isCompletedStatus(s)) return 'bg-slate-100 text-slate-600'
  return 'bg-medical-soft text-medical'
})

function formatWhen(value?: string | null) {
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

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function primaryDiagnosis(r: MedicalRecordDto) {
  const d = r.diagnoses?.find((x) => x.isPrimary) ?? r.diagnoses?.[0]
  return d?.description || ''
}

function applyRecordToForm(r: MedicalRecordDto | null) {
  if (!r) return
  form.chiefComplaint = r.chiefComplaint ?? ''
  form.symptoms = r.symptoms ?? ''
  form.clinicalNotes = r.clinicalNotes ?? ''
  form.doctorInstructions = r.doctorInstructions ?? ''
  form.followUpRecommendations = r.followUpRecommendations ?? ''
  const d = r.diagnoses?.find((x) => x.isPrimary) ?? r.diagnoses?.[0]
  form.diagnosisCode = d?.code ?? ''
  form.diagnosisDescription = d?.description ?? ''
}

async function load() {
  pageLoading.value = true
  try {
    const appt = await getDoctorAppointment(bookingId.value)
    appointment.value = appt
    history.value = await getPatientHistory(bookingId.value)
    const existing = await getConsultationRecordStubOrNull(bookingId.value)
    record.value = existing
    applyRecordToForm(existing)
  } catch (e) {
    appointment.value = null
    toast.error(apiMessage(e, t('common.error')))
  } finally {
    pageLoading.value = false
  }
}

async function onOpen() {
  busy.value = true
  try {
    appointment.value = await openConsultation(bookingId.value)
    toast.success(t('doctor.openedOk'))
  } catch (e) {
    toast.error(apiMessage(e, t('common.error')))
  } finally {
    busy.value = false
  }
}

async function onSave() {
  if (!form.diagnosisDescription.trim() && !form.clinicalNotes.trim() && !form.chiefComplaint.trim()) {
    toast.error(t('doctor.saveNeedsContent'))
    return
  }
  busy.value = true
  try {
    const saved = await saveConsultation(bookingId.value, {
      chiefComplaint: form.chiefComplaint || null,
      symptoms: form.symptoms || null,
      clinicalNotes: form.clinicalNotes || null,
      doctorInstructions: form.doctorInstructions || null,
      followUpRecommendations: form.followUpRecommendations || null,
      diagnosisCode: form.diagnosisCode || null,
      diagnosisDescription: form.diagnosisDescription || null,
    })
    record.value = saved
    applyRecordToForm(saved)
    // Refresh status after save (Accepted may become InConsultation)
    appointment.value = await getDoctorAppointment(bookingId.value)
    toast.success(t('doctor.savedOk'))
  } catch (e) {
    toast.error(apiMessage(e, t('common.error')))
  } finally {
    busy.value = false
  }
}

async function onComplete() {
  if (!form.diagnosisDescription.trim() && !primaryDiagnosis(record.value ?? { id: '', bookingId: '', diagnoses: [] })) {
    toast.error(t('doctor.completeNeedsDiagnosis'))
    return
  }
  // Ensure latest diagnosis is persisted before complete
  busy.value = true
  try {
    if (canEdit.value) {
      await saveConsultation(bookingId.value, {
        chiefComplaint: form.chiefComplaint || null,
        symptoms: form.symptoms || null,
        clinicalNotes: form.clinicalNotes || null,
        doctorInstructions: form.doctorInstructions || null,
        followUpRecommendations: form.followUpRecommendations || null,
        diagnosisCode: form.diagnosisCode || null,
        diagnosisDescription: form.diagnosisDescription || null,
      })
    }
    appointment.value = await completeConsultation(bookingId.value)
    toast.success(t('doctor.completedOk'))
  } catch (e) {
    toast.error(apiMessage(e, t('common.error')))
  } finally {
    busy.value = false
  }
}

async function onFile(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || !recordId.value) return
  busy.value = true
  try {
    const meta = await uploadConsultationAttachment(recordId.value, file)
    const list = [...(record.value?.attachments ?? []), meta]
    record.value = { ...(record.value as MedicalRecordDto), attachments: list }
    toast.success(t('doctor.attachmentOk'))
  } catch (e) {
    toast.error(apiMessage(e, t('common.error')))
  } finally {
    busy.value = false
    input.value = ''
  }
}

onMounted(load)
</script>

<style scoped>
.doctor-input {
  @apply w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-app-text outline-none transition placeholder:text-slate-400 focus:border-medical focus:ring-2 focus:ring-medical/20;
}
.doctor-btn {
  @apply inline-flex items-center justify-center rounded-xl bg-medical px-4 py-2.5 text-sm font-bold text-white transition hover:bg-medical-dark focus:outline-none focus:ring-2 focus:ring-medical/30 disabled:cursor-not-allowed disabled:opacity-50;
}
.doctor-btn-accent {
  @apply inline-flex items-center justify-center rounded-xl bg-medical-accent px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-medical-accent/30 disabled:cursor-not-allowed disabled:opacity-50;
}
</style>
