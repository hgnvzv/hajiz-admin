<template>
  <div class="space-y-6" :dir="dir">
    <PageHeader :title="t('med.doctorDetail')" :description="t('med.noRecords')">
      <template #actions>
        <RouterLink to="/medical/doctors" class="btn-secondary">{{ t('common.back') }}</RouterLink>
      </template>
    </PageHeader>
    <div v-if="loading" class="rounded-2xl border bg-white py-16"><LoadingSpinner /></div>
    <ErrorBanner
      v-else-if="error"
      :message="error"
      :retry="load"
      :retry-label="t('common.retry')"
    />
    <template v-else-if="item">
      <div class="rounded-2xl border border-brand/15 bg-white p-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="flex items-center gap-4">
            <DoctorAvatar :photo-url="item.photoUrl" :name="item.fullName" size="lg" />
            <div>
              <h2 class="text-2xl font-black">{{ item.fullName || '—' }}</h2>
              <p v-if="item.professionalTitle" class="mt-1 text-sm text-app-muted">{{ item.professionalTitle }}</p>
              <p class="mt-1 text-sm font-bold text-brand">{{ specialtyText(item) }}</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span
              v-if="item.isActive != null"
              class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold"
              :class="item.isActive ? 'bg-accent-light text-accent-dark ring-1 ring-accent/30' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'"
            >
              {{ item.isActive ? t('med.active') : t('med.inactive') }}
            </span>
            <DomainBadge v-if="hasDomain" :domain-type="item.domainType" />
          </div>
        </div>
        <dl class="mt-6 grid gap-3 text-sm md:grid-cols-3">
          <div>
            <dt class="text-slate-500">{{ t('med.fee') }}</dt>
            <dd class="font-bold">{{ item.consultationFee == null ? '—' : formatMoneyIQD(item.consultationFee) }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">{{ t('med.experience') }}</dt>
            <dd class="font-bold">{{ item.yearsOfExperience == null ? '—' : formatNumber(item.yearsOfExperience) }}</dd>
          </div>
          <div v-if="item.degree">
            <dt class="text-slate-500">{{ t('med.degree') }}</dt>
            <dd class="font-bold">{{ item.degree }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">{{ t('med.clinicalPin') }}</dt>
            <dd class="font-bold">{{ flagLabel(item.hasClinicalPin, t('med.pinSet'), t('med.pinUnset')) }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">{{ t('med.loginAccount') }}</dt>
            <dd class="font-bold">{{ flagLabel(item.hasLoginAccount, t('med.loginYes'), t('med.loginNo')) }}</dd>
          </div>
          <div v-if="item.phone">
            <dt class="text-slate-500">{{ t('common.phone') }}</dt>
            <dd class="font-bold">{{ item.phone }}</dd>
          </div>
          <div v-if="item.clinicName">
            <dt class="text-slate-500">{{ t('med.clinic') }}</dt>
            <dd class="font-bold">{{ item.clinicName }}</dd>
          </div>
          <div v-if="item.address">
            <dt class="text-slate-500">{{ t('common.address') }}</dt>
            <dd class="font-bold">{{ item.address }}</dd>
          </div>
          <div v-if="item.city">
            <dt class="text-slate-500">{{ t('med.city') }}</dt>
            <dd class="font-bold">{{ item.city }}</dd>
          </div>
          <div v-if="item.areaName">
            <dt class="text-slate-500">{{ t('med.area') }}</dt>
            <dd class="font-bold">{{ item.areaName }}</dd>
          </div>
          <div v-if="item.defaultAppointmentDurationMinutes != null">
            <dt class="text-slate-500">{{ t('med.duration') }}</dt>
            <dd class="font-bold">{{ formatNumber(item.defaultAppointmentDurationMinutes) }}</dd>
          </div>
          <div v-if="item.acceptsNewPatients != null">
            <dt class="text-slate-500">{{ t('med.acceptsNew') }}</dt>
            <dd class="font-bold">{{ item.acceptsNewPatients ? t('common.yes') : t('common.no') }}</dd>
          </div>
          <div v-if="item.avgRating != null">
            <dt class="text-slate-500">{{ t('med.rating') }}</dt>
            <dd class="font-bold">
              {{ formatNumber(item.avgRating) }}
              <span v-if="item.totalReviews != null" class="text-app-muted">
                ({{ formatNumber(item.totalReviews) }} {{ t('med.reviews') }})
              </span>
            </dd>
          </div>
          <div v-if="item.portalLoginUrl">
            <dt class="text-slate-500">{{ t('med.portalUrl') }}</dt>
            <dd class="font-bold break-all">{{ item.portalLoginUrl }}</dd>
          </div>
        </dl>
        <p v-if="biography" class="mt-4 text-sm text-app-text">{{ biography }}</p>
      </div>

      <div class="rounded-2xl border bg-white p-6">
        <h3 class="font-black">{{ t('med.affiliations') }}</h3>
        <p v-if="!item.affiliations.length" class="mt-3 text-sm text-slate-500">{{ t('common.empty') }}</p>
        <ul v-else class="mt-3 space-y-2 text-sm">
          <li
            v-for="(a, i) in item.affiliations"
            :key="String(a.id ?? a.clinicBusinessId ?? i)"
            class="rounded-xl bg-brand-light px-3 py-2 font-bold text-brand-dark"
          >
            <RouterLink
              v-if="clinicId(a)"
              :to="`/medical/clinics/${clinicId(a)}`"
              class="hover:underline"
            >
              {{ affiliationName(a) }}
            </RouterLink>
            <span v-else>{{ affiliationName(a) }}</span>
            <span v-if="a.roleAtClinic" class="ms-2 text-xs font-normal text-app-muted">{{ a.roleAtClinic }}</span>
          </li>
        </ul>
      </div>

      <p class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        {{ t('med.noRecords') }}
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getPublicMedicalDoctor } from '@/api/domains'
import DomainBadge from '@/components/common/DomainBadge.vue'
import ErrorBanner from '@/components/common/ErrorBanner.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import DoctorAvatar from '@/components/medical/DoctorAvatar.vue'
import { useI18n } from '@/composables/useI18n'
import { parseDomainType } from '@/utils/domain'
import { apiLoadError } from '@/utils/error'
import { formatMoneyIQD, formatNumber } from '@/utils/format'
import { isGuid } from '@/utils/admin'
import { mapDoctorCatalogRow, specialtyText, type DoctorCatalogRow } from '@/utils/medicalDoctors'

const route = useRoute()
const { t, dir, locale } = useI18n()
const loading = ref(true)
const error = ref<string | null>(null)
const item = ref<DoctorCatalogRow | null>(null)

const hasDomain = computed(() => parseDomainType(item.value?.domainType) != null)
const biography = computed(() => {
  if (!item.value) return ''
  return locale.value === 'ar'
    ? item.value.biographyAr || item.value.biography || ''
    : item.value.biography || item.value.biographyAr || ''
})

function flagLabel(value: boolean | null, yes: string, no: string) {
  if (value == null) return '—'
  return value ? yes : no
}

function clinicId(row: Record<string, unknown>) {
  const raw = row.clinicBusinessId ?? row.ClinicBusinessId ?? row.businessId
  const id = raw == null ? '' : String(raw).trim()
  return isGuid(id) ? id : ''
}

function affiliationName(row: Record<string, unknown>) {
  const name = row.clinicName ?? row.ClinicName ?? row.nameAr ?? row.name
  return name ? String(name) : '—'
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const res = await getPublicMedicalDoctor(String(route.params.id))
    item.value = mapDoctorCatalogRow(res.data)
  } catch (e) {
    item.value = null
    error.value = apiLoadError(e, { fallback: t('med.doctorLoadFailed') })
  } finally {
    loading.value = false
  }
}

onMounted(load)

watch(locale, () => {
  if (error.value) load()
})
</script>
