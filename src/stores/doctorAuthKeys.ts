/** Token / session keys for the doctor portal — never share with admin_* keys. */

export const DOCTOR_TOKEN_KEY = 'hajiz_doctor_token'
export const DOCTOR_USER_KEY = 'hajiz_doctor_session'

export function getDoctorToken(): string {
  return localStorage.getItem(DOCTOR_TOKEN_KEY) || ''
}

export function clearDoctorSession(): void {
  localStorage.removeItem(DOCTOR_TOKEN_KEY)
  localStorage.removeItem(DOCTOR_USER_KEY)
}
