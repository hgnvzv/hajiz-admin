const ERROR_CODE_MESSAGES: Record<string, string> = {
  CUSTOMER_WALLET_DISABLED: 'محفظة الزبون معطّلة',
  WALLET_PAUSED: 'رصيد المزوّد منتهٍ',
}

export function apiStatus(err: unknown): number | undefined {
  const e = err as { response?: { status?: number } }
  return typeof e.response?.status === 'number' ? e.response.status : undefined
}

export function apiMessage(err: unknown, fallback = 'حدث خطأ غير متوقع'): string {
  const e = err as {
    response?: { data?: { message?: string; error?: string; errorCode?: string } }
    message?: string
  }
  const d = e.response?.data
  const code = String(d?.errorCode ?? '')
  if (code === 'VALIDATION_FAILED' && typeof d?.message === 'string' && d.message) {
    return d.message
  }
  if (code && ERROR_CODE_MESSAGES[code]) return ERROR_CODE_MESSAGES[code]
  return (typeof d?.message === 'string' && d.message) ||
    (typeof d?.error === 'string' && d.error) ||
    e.message ||
    fallback
}

/** Table/list load failures, including a missing route (HTTP 404). */
export function apiLoadError(
  err: unknown,
  options: { fallback: string; notFound?: string },
): string {
  const status = apiStatus(err)
  const detail = apiMessage(err, options.fallback)
  if (status === 404) {
    const missing = options.notFound ?? options.fallback
    return detail && detail !== options.fallback ? `${missing} — ${detail}` : missing
  }
  if (status) return `${options.fallback} (${status}) — ${detail}`
  return detail
}
