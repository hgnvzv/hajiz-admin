<template>
  <div class="space-y-6" :dir="dir">
    <PageHeader
      :title="t('med.doctors')"
      :description="t('med.doctorsDesc')"
      :crumbs="[{ label: t('nav.dashboard'), to: '/dashboard' }, { label: t('med.doctors') }]"
    />
    <DataTable
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :error="error"
      :total="total"
      :page="page"
      :page-size="pageSize"
      :empty-text="t('med.doctorsEmpty')"
      show-index
      @page-change="onPage"
      @retry="load"
    >
      <template #cell-doctor="{ row }">
        <div class="flex items-center gap-3">
          <DoctorAvatar :photo-url="asDoctor(row).photoUrl" :name="asDoctor(row).fullName" />
          <div class="min-w-0">
            <RouterLink
              v-if="asDoctor(row).id"
              :to="`/medical/doctors/${asDoctor(row).id}`"
              class="font-bold text-brand hover:underline"
            >
              {{ asDoctor(row).fullName || '—' }}
            </RouterLink>
            <span v-else class="font-bold">{{ asDoctor(row).fullName || '—' }}</span>
            <p v-if="asDoctor(row).professionalTitle" class="text-xs text-app-muted">
              {{ asDoctor(row).professionalTitle }}
            </p>
          </div>
        </div>
      </template>
      <template #cell-specialties="{ row }">{{ specialtyText(asDoctor(row)) }}</template>
      <template #cell-consultationFee="{ row }">{{ formatFee(asDoctor(row).consultationFee) }}</template>
      <template #cell-yearsOfExperience="{ row }">{{ formatExperience(asDoctor(row).yearsOfExperience) }}</template>
      <template #cell-isActive="{ row }">
        <span
          v-if="asDoctor(row).isActive != null"
          class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold"
          :class="asDoctor(row).isActive ? 'bg-accent-light text-accent-dark ring-1 ring-accent/30' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'"
        >
          {{ asDoctor(row).isActive ? t('med.active') : t('med.inactive') }}
        </span>
        <span v-else>—</span>
      </template>
      <template #cell-hasClinicalPin="{ row }">
        {{ flagLabel(asDoctor(row).hasClinicalPin, t('med.pinSet'), t('med.pinUnset')) }}
      </template>
      <template #cell-hasLoginAccount="{ row }">
        {{ flagLabel(asDoctor(row).hasLoginAccount, t('med.loginYes'), t('med.loginNo')) }}
      </template>
      <template #cell-actions="{ row }">
        <RouterLink
          v-if="asDoctor(row).id"
          :to="`/medical/doctors/${asDoctor(row).id}`"
          class="rounded-lg bg-brand-light px-2.5 py-1.5 text-xs font-bold text-brand"
        >
          {{ t('common.details') }}
        </RouterLink>
      </template>
    </DataTable>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { getPublicMedicalDoctors } from '@/api/domains'
import DataTable, { type ColumnDef } from '@/components/common/DataTable.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import DoctorAvatar from '@/components/medical/DoctorAvatar.vue'
import { useI18n } from '@/composables/useI18n'
import { normalizePaged } from '@/utils/admin'
import { apiLoadError } from '@/utils/error'
import { formatMoneyIQD, formatNumber } from '@/utils/format'
import { mapDoctorCatalogRow, specialtyText, type DoctorCatalogRow } from '@/utils/medicalDoctors'

const { t, dir, locale } = useI18n()

const columns = computed<ColumnDef[]>(() => [
  { key: 'doctor', label: t('med.doctor') },
  { key: 'specialties', label: t('med.specialtyList') },
  { key: 'consultationFee', label: t('med.fee') },
  { key: 'yearsOfExperience', label: t('med.experience') },
  { key: 'isActive', label: t('common.status') },
  { key: 'hasClinicalPin', label: t('med.clinicalPin') },
  { key: 'hasLoginAccount', label: t('med.loginAccount') },
  { key: 'actions', label: t('common.actions') },
])

const rows = ref<DoctorCatalogRow[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const total = ref(0)
const page = ref(1)
const pageSize = 20

function asDoctor(row: Record<string, unknown>): DoctorCatalogRow {
  return mapDoctorCatalogRow(row)
}

function formatFee(value: number | null) {
  return value == null ? '—' : formatMoneyIQD(value)
}

function formatExperience(value: number | null) {
  if (value == null) return '—'
  return formatNumber(value)
}

function flagLabel(value: boolean | null, yes: string, no: string) {
  if (value == null) return '—'
  return value ? yes : no
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const res = await getPublicMedicalDoctors({ independentOnly: false, page: page.value, pageSize })
    const d = normalizePaged(res.data)
    rows.value = d.items.map((item) => mapDoctorCatalogRow(item))
    total.value = d.total
  } catch (e) {
    rows.value = []
    total.value = 0
    error.value = apiLoadError(e, { fallback: t('med.doctorsLoadFailed') })
  } finally {
    loading.value = false
  }
}

function onPage(p: number) {
  page.value = p
  load()
}

onMounted(load)

watch(locale, () => {
  if (error.value) load()
})
</script>
