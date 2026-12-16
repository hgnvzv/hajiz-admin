<template>
  <div class="space-y-6" :dir="dir">
    <PageHeader
      :title="t('customers.title')"
      :description="t('customers.desc')"
      :crumbs="[{ label: t('nav.dashboard'), to: '/dashboard' }, { label: t('customers.title') }]"
    />

    <div class="filter-card">
      <label class="label-field">{{ t('customers.search') }}</label>
      <div class="flex flex-wrap gap-2">
        <input
          v-model="search"
          type="search"
          class="input-field min-w-[200px] flex-1"
          :placeholder="t('customers.searchPlaceholder')"
          @keyup.enter="apply"
        />
        <button type="button" class="btn-primary px-6" @click="apply">
          {{ t('common.search') }}
        </button>
      </div>
    </div>

    <DataTable
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :error="error"
      :total="total"
      :page="page"
      :page-size="pageSize"
      :empty-text="t('customers.empty')"
      show-index
      @page-change="onPage"
      @retry="load"
    >
      <template #cell-fullName="{ row }">
        <RouterLink :to="`/customers/${row.id}`" class="font-bold text-brand hover:underline">
          {{ row.fullName ?? row.name }}
        </RouterLink>
      </template>
      <template #cell-totalSpent="{ row }">
        {{ formatMoney(row.totalSpent as number) }}
      </template>
      <template #cell-createdAt="{ row }">
        {{ formatDateShort(row.createdAt as string) }}
      </template>
      <template #cell-status="{ row }">
        <StatusBadge :status="isBlocked(row) ? 'blocked' : 'active'" />
      </template>
      <template #cell-actions="{ row }">
        <div class="flex flex-wrap gap-1">
          <RouterLink
            :to="`/customers/${row.id}`"
            class="rounded-lg bg-brand-light px-2 py-1 text-xs font-bold text-brand"
          >
            {{ t('customers.view') }}
          </RouterLink>
          <button
            v-if="!isBlocked(row)"
            type="button"
            class="rounded-lg bg-red-50 px-2 py-1 text-xs font-bold text-danger"
            @click="openBlock(row)"
          >
            {{ t('customers.block') }}
          </button>
          <button
            v-else
            type="button"
            class="rounded-lg bg-accent-light px-2 py-1 text-xs font-bold text-accent-dark"
            @click="doUnblock(row)"
          >
            {{ t('customers.unblock') }}
          </button>
        </div>
      </template>
    </DataTable>

    <ConfirmModal
      v-model="showBlock"
      :title="t('customers.blockTitle')"
      :confirm-text="t('customers.block')"
      confirm-color="danger"
      @confirm="confirmBlock"
    >
      <textarea
        v-model="blockReason"
        rows="3"
        class="input-field mt-2"
        :placeholder="t('customers.blockReason')"
      />
    </ConfirmModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import { getCustomers, blockCustomer, unblockCustomer } from '@/api'
import DataTable, { type ColumnDef } from '@/components/common/DataTable.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import { formatDateShort, formatMoney } from '@/utils/format'
import { apiLoadError, apiMessage } from '@/utils/error'
import { normalizePaged } from '@/utils/admin'
import { useI18n } from '@/composables/useI18n'

const toast = useToast()
const { t, dir, locale } = useI18n()

function isBlocked(row: Record<string, unknown>) {
  if (row.isBlocked != null || row.blocked != null) return !!(row.isBlocked ?? row.blocked)
  return row.isActive === false
}

const columns = computed<ColumnDef[]>(() => [
  { key: 'fullName', label: t('customers.name') },
  { key: 'phone', label: t('common.phone') },
  { key: 'totalBookings', label: t('customers.bookings') },
  { key: 'totalSpent', label: t('customers.spent') },
  { key: 'createdAt', label: t('customers.registered') },
  { key: 'status', label: t('common.status') },
  { key: 'actions', label: t('common.actions') },
])

const rows = ref<Record<string, unknown>[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const total = ref(0)
const page = ref(1)
const pageSize = 20
const search = ref('')

const showBlock = ref(false)
const blockReason = ref('')
const blockRow = ref<Record<string, unknown> | null>(null)

async function load() {
  loading.value = true
  error.value = null
  try {
    const res = await getCustomers({
      search: search.value || undefined,
      page: page.value,
      pageSize,
    })
    const d = normalizePaged(res.data)
    rows.value = d.items
    total.value = d.total
  } catch (e) {
    rows.value = []
    total.value = 0
    error.value = apiLoadError(e, {
      fallback: t('customers.loadFailed'),
      notFound: t('customers.notFound'),
    })
  } finally {
    loading.value = false
  }
}

function apply() {
  page.value = 1
  load()
}

function onPage(p: number) {
  page.value = p
  load()
}

function openBlock(row: Record<string, unknown>) {
  blockRow.value = row
  blockReason.value = ''
  showBlock.value = true
}

async function confirmBlock() {
  if (!blockRow.value?.id) return
  try {
    await blockCustomer(String(blockRow.value.id), blockReason.value || '—')
    toast.success(t('customers.blockedOk'))
    load()
  } catch (e) {
    toast.error(apiMessage(e))
  }
}

async function doUnblock(row: Record<string, unknown>) {
  try {
    await unblockCustomer(String(row.id))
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
