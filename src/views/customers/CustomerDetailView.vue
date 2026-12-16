<template>
  <div class="space-y-6" :dir="dir">
    <RouterLink to="/customers" class="text-sm font-bold text-brand hover:underline">← {{ t('customers.back') }}</RouterLink>

    <LoadingSpinner v-if="loading" />
    <ErrorBanner
      v-else-if="error"
      :message="error"
      :retry="load"
      :retry-label="t('common.retry')"
    />
    <template v-else-if="cust">
      <div class="page-card p-6">
        <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 class="text-2xl font-black">{{ cust.fullName ?? cust.name }}</h1>
            <p class="text-app-muted">{{ cust.phone }}</p>
            <p class="mt-2 text-xs text-app-muted">{{ t('customers.joined') }} {{ formatDateShort(cust.createdAt as string) }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <StatusBadge :status="custBlocked ? 'blocked' : 'active'" />
            <button
              v-if="!custBlocked"
              type="button"
              class="btn-danger"
              @click="showBlock = true"
            >
              {{ t('customers.block') }}
            </button>
            <button
              v-else
              type="button"
              class="btn-accent"
              @click="doUnblock"
            >
              {{ t('customers.unblock') }}
            </button>
          </div>
        </div>

        <div class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="rounded-xl bg-brand-light/70 p-4 text-center">
            <p class="text-2xl font-black text-brand">{{ st?.totalBookings ?? 0 }}</p>
            <p class="text-xs text-app-muted">{{ t('customers.totalBookings') }}</p>
          </div>
          <div class="rounded-xl bg-accent-light p-4 text-center">
            <p class="text-2xl font-black text-accent-dark">{{ formatMoney(st?.totalSpent as number) }}</p>
            <p class="text-xs text-app-muted">{{ t('customers.totalSpent') }}</p>
          </div>
          <div class="rounded-xl bg-red-50 p-4 text-center">
            <p class="text-2xl font-black text-danger">{{ st?.cancelledBookings ?? 0 }}</p>
            <p class="text-xs text-app-muted">{{ t('customers.cancelled') }}</p>
          </div>
        </div>
      </div>

      <div class="page-card overflow-hidden">
        <div class="border-b border-border px-5 py-4 font-black">{{ t('customers.history') }}</div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-brand text-white">
              <tr>
                <th class="px-4 py-3">{{ t('customers.business') }}</th>
                <th class="px-4 py-3">{{ t('customers.service') }}</th>
                <th class="px-4 py-3">{{ t('customers.date') }}</th>
                <th class="px-4 py-3">{{ t('customers.amount') }}</th>
                <th class="px-4 py-3">{{ t('common.status') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr v-if="!bookings.length">
                <td colspan="5" class="px-4 py-10 text-center text-app-muted">{{ t('customers.noBookings') }}</td>
              </tr>
              <tr v-for="b in bookings" :key="String(b.id)">
                <td class="px-4 py-3">{{ b.businessName ?? '—' }}</td>
                <td class="px-4 py-3">{{ b.serviceName ?? '—' }}</td>
                <td class="px-4 py-3">{{ formatDateShort(b.appointmentDate as string) }}</td>
                <td class="px-4 py-3">{{ formatMoney(b.totalPrice as number) }}</td>
                <td class="px-4 py-3"><StatusBadge :status="String(b.status ?? 'pending')" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <ConfirmModal
      v-model="showBlock"
      :title="t('customers.blockTitle')"
      :confirm-text="t('customers.block')"
      confirm-color="danger"
      @confirm="confirmBlock"
    >
      <textarea v-model="blockReason" rows="3" class="input-field mt-2" />
    </ConfirmModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { getCustomerDetail, blockCustomer, unblockCustomer } from '@/api'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import ErrorBanner from '@/components/common/ErrorBanner.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import { formatDateShort, formatMoney } from '@/utils/format'
import { apiLoadError, apiMessage, apiStatus } from '@/utils/error'
import { useI18n } from '@/composables/useI18n'

const route = useRoute()
const toast = useToast()
const { t, dir, locale } = useI18n()

const loading = ref(true)
const error = ref<string | null>(null)
const cust = ref<Record<string, unknown> | null>(null)
const showBlock = ref(false)
const blockReason = ref('')

const custBlocked = computed(() => {
  const row = cust.value
  if (!row) return false
  if (row.isBlocked != null || row.blocked != null) return !!(row.isBlocked ?? row.blocked)
  return row.isActive === false
})

const st = computed(() => cust.value?.stats as Record<string, unknown> | undefined)
const bookings = computed(() => {
  const b = cust.value?.bookings
  return Array.isArray(b) ? (b as Record<string, unknown>[]) : []
})

async function load() {
  loading.value = true
  error.value = null
  try {
    const res = await getCustomerDetail(route.params.id as string)
    cust.value = res.data as Record<string, unknown>
  } catch (e) {
    cust.value = null
    const status = apiStatus(e)
    const detail = apiMessage(e, t('customers.detailFailed'))
    if (status === 404 && detail.includes('غير موجود')) {
      error.value = t('customers.missing')
    } else {
      error.value = apiLoadError(e, {
        fallback: t('customers.detailFailed'),
        notFound: t('customers.notFound'),
      })
    }
  } finally {
    loading.value = false
  }
}

async function confirmBlock() {
  try {
    await blockCustomer(route.params.id as string, blockReason.value || '—')
    toast.success(t('customers.blockedOk'))
    showBlock.value = false
    load()
  } catch (e) {
    toast.error(apiMessage(e))
  }
}

async function doUnblock() {
  try {
    await unblockCustomer(route.params.id as string)
    toast.success(t('customers.unblockedOk'))
    load()
  } catch (e) {
    toast.error(apiMessage(e))
  }
}

watch(locale, () => {
  if (error.value) load()
})

onMounted(load)
</script>
