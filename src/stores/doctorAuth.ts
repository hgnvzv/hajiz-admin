import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  doctorLogin,
  doctorLogoutRemote,
  DOCTOR_LOGIN_USE_STUB,
  type DoctorSessionDto,
} from '@/api/doctorPortal'
import {
  clearDoctorSession,
  DOCTOR_TOKEN_KEY,
  DOCTOR_USER_KEY,
  getDoctorToken,
} from '@/stores/doctorAuthKeys'

function readStoredSession(): DoctorSessionDto | null {
  try {
    const raw = localStorage.getItem(DOCTOR_USER_KEY)
    if (!raw) return null
    return JSON.parse(raw) as DoctorSessionDto
  } catch {
    return null
  }
}

export const useDoctorAuthStore = defineStore('doctorAuth', () => {
  const token = ref(getDoctorToken())
  const session = ref<DoctorSessionDto | null>(readStoredSession())
  const isLoggedIn = computed(() => !!token.value)
  const isStubSession = computed(
    () => DOCTOR_LOGIN_USE_STUB || (token.value?.startsWith('stub-doctor-token-') ?? false),
  )

  async function login(clinicPhone: string, pin: string) {
    const s = await doctorLogin({ clinicPhone, pin })
    token.value = s.accessToken
    session.value = s
    localStorage.setItem(DOCTOR_TOKEN_KEY, s.accessToken)
    localStorage.setItem(DOCTOR_USER_KEY, JSON.stringify(s))
  }

  async function logout() {
    try {
      await doctorLogoutRemote()
    } finally {
      token.value = ''
      session.value = null
      clearDoctorSession()
      const { default: router } = await import('@/router')
      if (router.currentRoute.value.path.startsWith('/doctor')) {
        await router.push('/doctor/login')
      }
    }
  }

  return { token, session, isLoggedIn, isStubSession, login, logout }
})
