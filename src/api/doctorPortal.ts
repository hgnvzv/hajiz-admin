import axios, { type AxiosInstance } from 'axios'
import {
  clearDoctorSession,
  DOCTOR_TOKEN_KEY,
  getDoctorToken,
} from '@/stores/doctorAuthKeys'

/**
 * Standalone doctor portal HTTP client — isolated from admin axios.
 * 401 → /doctor/login (never admin /login).
 *
 * Contract: internal/doctor-portal-backend-api-contract.md
 * Live mode: POST /api/auth/doctor/login + ClinicalOnly me/dashboard/appointments.
 * Set VITE_API_BASE (e.g. http://localhost:5116/api) to hit a local Backend build.
 */
export const DOCTOR_LOGIN_USE_STUB = false

/** Contract: POST /api/auth/doctor/login (axios base already includes /api). */
export const DOCTOR_LOGIN_PATH = '/auth/doctor/login'

const DEFAULT_API_BASE = 'https://hajez-backend-new-production.up.railway.app/api'
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/?$/, '') || DEFAULT_API_BASE

export interface DoctorLoginPayload {
  clinicPhone: string
  pin: string
}

export interface DoctorSessionDto {
  accessToken: string
  sessionId?: string
  doctorProfileId: string
  doctorName: string
  businessId: string
  clinicName?: string
  /** @deprecated prefer specialtyNamesAr from contract */
  specialtyName?: string
  specialtyNamesAr?: string[]
  expiresAtUtc?: string
}

/** Contract: GET /api/clinical/medical/me */
export interface DoctorMeDto {
  doctorProfileId: string
  doctorName: string
  professionalTitle?: string | null
  photoUrl?: string | null
  specialtyNamesAr: string[]
  businessId: string
  clinicName: string
  clinicPhone?: string
}

export interface DoctorDashboardCounts {
  today: number
  pending: number
  inProgress: number
  completed: number
}

/** Mirrors Backend MedicalAppointmentDto (camelCase JSON). */
export interface MedicalAppointmentDto {
  id: string
  doctorProfileId?: string
  doctorName?: string
  customerName?: string | null
  customerPhone?: string | null
  clinicBusinessId?: string | null
  clinicName?: string | null
  bookedAt: string
  totalDuration?: number
  totalPrice?: number
  status: string
  medicalVisitType?: number | null
  customerNotes?: string | null
  clinicAddress?: string | null
}

export interface MedicalDiagnosisDto {
  id?: string
  code?: string
  description: string
  descriptionAr?: string | null
  isPrimary?: boolean
}

export interface MedicalAttachmentDto {
  id: string
  fileName: string
  contentType: string
  sizeBytes: number
  downloadPath?: string
}

export interface MedicalRecordDto {
  id: string
  medicalVisitId?: string
  bookingId: string
  doctorProfileId?: string
  doctorName?: string
  clinicBusinessId?: string | null
  visitedAtUtc?: string
  chiefComplaint?: string | null
  clinicalNotes?: string | null
  symptoms?: string | null
  doctorInstructions?: string | null
  followUpRecommendations?: string | null
  diagnoses?: MedicalDiagnosisDto[]
  prescriptions?: unknown[]
  treatments?: { id?: string; name: string; description?: string | null }[]
  tests?: unknown[]
  attachments?: MedicalAttachmentDto[]
}

/** Body for PUT .../consultation — matches MedicalClinicalController SaveClinicalConsultationDto. */
export interface SaveClinicalConsultationPayload {
  chiefComplaint?: string | null
  clinicalNotes?: string | null
  symptoms?: string | null
  doctorInstructions?: string | null
  followUpRecommendations?: string | null
  diagnosisCode?: string | null
  diagnosisDescription?: string | null
}

/** Normalized list row for dashboard. */
export interface DoctorAppointmentRow {
  id: string
  patientName: string
  patientPhone?: string
  appointmentAt: string
  status: string
  statusLabel?: string
  clinicName?: string
  customerNotes?: string
  raw: MedicalAppointmentDto
}

const doctorApi: AxiosInstance = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

doctorApi.interceptors.request.use((config) => {
  const token = getDoctorToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

doctorApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      clearDoctorSession()
      if (!window.location.pathname.startsWith('/doctor/login')) {
        window.location.href = '/doctor/login'
      }
    }
    return Promise.reject(err)
  },
)

function delay(ms = 280) {
  return new Promise((r) => setTimeout(r, ms))
}

function newGuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `00000000-0000-4000-8000-${String(Date.now()).padStart(12, '0').slice(-12)}`
}

function todayIsoLocal(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00:00`
}

// ── Stub clinical store (only while login stub is on) ───────────────────────

interface StubState {
  appointments: MedicalAppointmentDto[]
  recordsByBooking: Record<string, MedicalRecordDto>
  historyByBooking: Record<string, MedicalRecordDto[]>
}

function buildStubState(): StubState {
  const a1 = '11111111-1111-4111-8111-111111111111'
  const a2 = '22222222-2222-4222-8222-222222222222'
  const a3 = '33333333-3333-4333-8333-333333333333'
  const now = new Date()
  const yesterday = new Date(now.getTime() - 86400000).toISOString()
  return {
    appointments: [
      {
        id: a1,
        doctorProfileId: '00000000-0000-4000-8000-000000000002',
        doctorName: 'طبيب (تجريبي)',
        customerName: 'أحمد علي',
        customerPhone: '07700000001',
        clinicName: 'عيادة (بانتظار عقد Backend)',
        bookedAt: todayIsoLocal(),
        totalDuration: 30,
        totalPrice: 25000,
        status: 'Accepted',
        customerNotes: 'ألم في الحلق منذ يومين',
      },
      {
        id: a2,
        doctorProfileId: '00000000-0000-4000-8000-000000000002',
        doctorName: 'طبيب (تجريبي)',
        customerName: 'سارة محمود',
        customerPhone: '07700000002',
        clinicName: 'عيادة (بانتظار عقد Backend)',
        bookedAt: todayIsoLocal().replace('T10', 'T11'),
        totalDuration: 20,
        totalPrice: 20000,
        status: 'InConsultation',
        customerNotes: null,
      },
      {
        id: a3,
        doctorProfileId: '00000000-0000-4000-8000-000000000002',
        doctorName: 'طبيب (تجريبي)',
        customerName: 'كريم حسن',
        customerPhone: '07700000003',
        clinicName: 'عيادة (بانتظار عقد Backend)',
        bookedAt: yesterday,
        totalDuration: 25,
        totalPrice: 25000,
        status: 'Completed',
        customerNotes: null,
      },
    ],
    recordsByBooking: {
      [a2]: {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        bookingId: a2,
        doctorName: 'طبيب (تجريبي)',
        chiefComplaint: 'صداع',
        clinicalNotes: 'فحص أولي',
        symptoms: 'صداع خفيف',
        doctorInstructions: '',
        followUpRecommendations: '',
        diagnoses: [{ code: '', description: 'صداع توتري', isPrimary: true }],
        attachments: [],
        treatments: [],
      },
    },
    historyByBooking: {
      [a1]: [],
      [a2]: [
        {
          id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          bookingId: '00000000-0000-4000-8000-hist00000001',
          visitedAtUtc: yesterday,
          doctorName: 'طبيب (تجريبي)',
          chiefComplaint: 'زيارة سابقة',
          clinicalNotes: 'تحسن جزئي',
          diagnoses: [{ description: 'التهاب حلق', isPrimary: true }],
          attachments: [],
        },
      ],
      [a3]: [],
    },
  }
}

let stubState: StubState | null = null

function stub(): StubState {
  if (!stubState) stubState = buildStubState()
  return stubState
}

export function resetDoctorPortalStubState(): void {
  stubState = buildStubState()
}

function stubAppointment(bookingId: string): MedicalAppointmentDto {
  const appt = stub().appointments.find((a) => a.id === bookingId)
  if (!appt) throw Object.assign(new Error('الموعد غير موجود'), { response: { status: 404, data: { message: 'الموعد غير موجود' } } })
  return appt
}

// ── Login ───────────────────────────────────────────────────────────────────

function stubSession(clinicPhone: string): DoctorSessionDto {
  const digits = clinicPhone.replace(/\D/g, '').slice(-4) || '0000'
  return {
    accessToken: `stub-doctor-token-${digits}`,
    sessionId: '00000000-0000-4000-8000-000000000001',
    doctorProfileId: '00000000-0000-4000-8000-000000000002',
    doctorName: 'طبيب (تجريبي)',
    businessId: '00000000-0000-4000-8000-000000000003',
    clinicName: 'عيادة (بانتظار عقد Backend)',
    specialtyNamesAr: ['باطنية'],
    specialtyName: 'باطنية',
    expiresAtUtc: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
  }
}

function readSpecialtyNames(raw: Record<string, unknown>): string[] {
  if (Array.isArray(raw.specialtyNamesAr)) {
    return raw.specialtyNamesAr.map((x) => String(x))
  }
  if (raw.specialtyName != null) return [String(raw.specialtyName)]
  return []
}

function normalizeLoginResponse(raw: Record<string, unknown>): DoctorSessionDto {
  const token = String(raw.accessToken ?? raw.token ?? '')
  if (!token) throw new Error('استجابة تسجيل دخول الطبيب غير صالحة')
  const specialtyNamesAr = readSpecialtyNames(raw)
  return {
    accessToken: token,
    sessionId: raw.sessionId != null ? String(raw.sessionId) : undefined,
    doctorProfileId: String(raw.doctorProfileId ?? ''),
    doctorName: String(raw.doctorName ?? raw.fullName ?? '—'),
    businessId: String(raw.businessId ?? ''),
    clinicName: raw.clinicName != null ? String(raw.clinicName) : undefined,
    specialtyNamesAr,
    specialtyName: specialtyNamesAr[0],
    expiresAtUtc: raw.expiresAtUtc != null ? String(raw.expiresAtUtc) : undefined,
  }
}

export async function doctorLogin(payload: DoctorLoginPayload): Promise<DoctorSessionDto> {
  const clinicPhone = payload.clinicPhone.trim()
  const pin = payload.pin.trim()
  if (!clinicPhone || !pin) throw new Error('رقم العيادة ورمز PIN مطلوبان')

  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    if (pin.length < 4) throw new Error('رمز PIN غير صالح')
    resetDoctorPortalStubState()
    return stubSession(clinicPhone)
  }

  try {
    const res = await doctorApi.post(DOCTOR_LOGIN_PATH, { clinicPhone, pin })
    return normalizeLoginResponse(res.data as Record<string, unknown>)
  } catch (err) {
    const e = err as { response?: { status?: number; data?: { message?: string } } }
    const status = e.response?.status
    const msg = e.response?.data?.message
    // Contract: generic auth errors; 429 rate limit
    if (status === 429) {
      throw Object.assign(new Error(msg || 'محاولات كثيرة، حاول لاحقاً'), { response: e.response })
    }
    if (status === 401 || status === 423) {
      throw Object.assign(new Error(msg || 'بيانات الدخول غير صحيحة'), { response: e.response })
    }
    throw err
  }
}

export async function doctorLogoutRemote(): Promise<void> {
  if (DOCTOR_LOGIN_USE_STUB || !getDoctorToken()) return
  try {
    await doctorApi.post('/clinical/medical/lock')
  } catch {
    /* local clear still happens in the store */
  }
}

// ── Normalization / status ──────────────────────────────────────────────────

export function appointmentStatusKey(status: string | number | undefined | null): string {
  return String(status ?? '').trim()
}

export function isAcceptedStatus(status: string | number | undefined | null): boolean {
  const s = appointmentStatusKey(status).toLowerCase()
  return s === 'accepted' || s === '2'
}

export function isInConsultationStatus(status: string | number | undefined | null): boolean {
  const s = appointmentStatusKey(status).toLowerCase()
  return s === 'inconsultation' || s === '8' || s.includes('consultation')
}

export function isCompletedStatus(status: string | number | undefined | null): boolean {
  const s = appointmentStatusKey(status).toLowerCase()
  return s === 'completed' || s === '4' || s.includes('complete')
}

export function normalizeAppointment(raw: Record<string, unknown> | MedicalAppointmentDto): MedicalAppointmentDto {
  const r = raw as Record<string, unknown>
  return {
    id: String(r.id ?? r.Id ?? ''),
    doctorProfileId: r.doctorProfileId != null ? String(r.doctorProfileId) : undefined,
    doctorName: r.doctorName != null ? String(r.doctorName) : undefined,
    customerName: r.customerName != null ? String(r.customerName) : r.CustomerName != null ? String(r.CustomerName) : null,
    customerPhone: r.customerPhone != null ? String(r.customerPhone) : null,
    clinicBusinessId: r.clinicBusinessId != null ? String(r.clinicBusinessId) : null,
    clinicName: r.clinicName != null ? String(r.clinicName) : null,
    bookedAt: String(r.bookedAt ?? r.BookedAt ?? r.appointmentAt ?? r.appointmentDate ?? ''),
    totalDuration: typeof r.totalDuration === 'number' ? r.totalDuration : undefined,
    totalPrice: typeof r.totalPrice === 'number' ? r.totalPrice : undefined,
    status: String(r.status ?? r.Status ?? ''),
    medicalVisitType: typeof r.medicalVisitType === 'number' ? r.medicalVisitType : null,
    customerNotes: r.customerNotes != null ? String(r.customerNotes) : null,
    clinicAddress: r.clinicAddress != null ? String(r.clinicAddress) : null,
  }
}

export function toAppointmentRow(appt: MedicalAppointmentDto): DoctorAppointmentRow {
  return {
    id: appt.id,
    patientName: appt.customerName || '—',
    patientPhone: appt.customerPhone ?? undefined,
    appointmentAt: appt.bookedAt,
    status: appt.status,
    statusLabel: appt.status,
    clinicName: appt.clinicName ?? undefined,
    customerNotes: appt.customerNotes ?? undefined,
    raw: appt,
  }
}

export function deriveDashboardCounts(rows: DoctorAppointmentRow[]): DoctorDashboardCounts {
  const todayStr = new Date().toISOString().slice(0, 10)
  let today = 0
  let pending = 0
  let inProgress = 0
  let completed = 0
  for (const row of rows) {
    const at = String(row.appointmentAt ?? '')
    if (at.startsWith(todayStr) || at.slice(0, 10) === todayStr) today += 1
    if (isInConsultationStatus(row.status)) inProgress += 1
    else if (isCompletedStatus(row.status)) completed += 1
    else if (isAcceptedStatus(row.status)) pending += 1
    else pending += 1
  }
  return { today, pending, inProgress, completed }
}

function normalizeRecord(raw: Record<string, unknown> | MedicalRecordDto): MedicalRecordDto {
  const r = raw as Record<string, unknown>
  const diagnosesRaw = Array.isArray(r.diagnoses) ? r.diagnoses : []
  const attachmentsRaw = Array.isArray(r.attachments) ? r.attachments : []
  const treatmentsRaw = Array.isArray(r.treatments) ? r.treatments : []
  return {
    id: String(r.id ?? ''),
    medicalVisitId: r.medicalVisitId != null ? String(r.medicalVisitId) : undefined,
    bookingId: String(r.bookingId ?? ''),
    doctorProfileId: r.doctorProfileId != null ? String(r.doctorProfileId) : undefined,
    doctorName: r.doctorName != null ? String(r.doctorName) : undefined,
    visitedAtUtc: r.visitedAtUtc != null ? String(r.visitedAtUtc) : undefined,
    chiefComplaint: r.chiefComplaint != null ? String(r.chiefComplaint) : null,
    clinicalNotes: r.clinicalNotes != null ? String(r.clinicalNotes) : null,
    symptoms: r.symptoms != null ? String(r.symptoms) : null,
    doctorInstructions: r.doctorInstructions != null ? String(r.doctorInstructions) : null,
    followUpRecommendations: r.followUpRecommendations != null ? String(r.followUpRecommendations) : null,
    diagnoses: diagnosesRaw.map((d) => {
      const x = d as Record<string, unknown>
      return {
        id: x.id != null ? String(x.id) : undefined,
        code: x.code != null ? String(x.code) : '',
        description: String(x.description ?? ''),
        isPrimary: Boolean(x.isPrimary ?? true),
      }
    }),
    treatments: treatmentsRaw.map((t) => {
      const x = t as Record<string, unknown>
      return {
        id: x.id != null ? String(x.id) : undefined,
        name: String(x.name ?? ''),
        description: x.description != null ? String(x.description) : null,
      }
    }),
    attachments: attachmentsRaw.map((a) => {
      const x = a as Record<string, unknown>
      return {
        id: String(x.id ?? newGuid()),
        fileName: String(x.fileName ?? 'file'),
        contentType: String(x.contentType ?? 'application/octet-stream'),
        sizeBytes: Number(x.sizeBytes ?? 0),
        downloadPath: x.downloadPath != null ? String(x.downloadPath) : undefined,
      }
    }),
  }
}

function parsePagedAppointments(data: unknown): { items: MedicalAppointmentDto[]; total: number } {
  if (Array.isArray(data)) {
    const items = data.map((x) => normalizeAppointment(x as Record<string, unknown>))
    return { items, total: items.length }
  }
  const d = data as { items?: unknown[]; Items?: unknown[]; total?: number; Total?: number }
  const list = d.items ?? d.Items ?? []
  const items = list.map((x) => normalizeAppointment(x as Record<string, unknown>))
  return { items, total: d.total ?? d.Total ?? items.length }
}

// ── Clinical APIs ───────────────────────────────────────────────────────────

/** Contract: GET /api/clinical/medical/me */
export async function getDoctorMe(): Promise<DoctorMeDto> {
  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    const s = stubSession('stub')
    return {
      doctorProfileId: s.doctorProfileId,
      doctorName: s.doctorName,
      professionalTitle: 'طبيب',
      photoUrl: null,
      specialtyNamesAr: s.specialtyNamesAr ?? [],
      businessId: s.businessId,
      clinicName: s.clinicName ?? '—',
      clinicPhone: '07700000000',
    }
  }
  const res = await doctorApi.get('/clinical/medical/me')
  const r = res.data as Record<string, unknown>
  return {
    doctorProfileId: String(r.doctorProfileId ?? ''),
    doctorName: String(r.doctorName ?? '—'),
    professionalTitle: r.professionalTitle != null ? String(r.professionalTitle) : null,
    photoUrl: r.photoUrl != null ? String(r.photoUrl) : null,
    specialtyNamesAr: readSpecialtyNames(r),
    businessId: String(r.businessId ?? ''),
    clinicName: String(r.clinicName ?? '—'),
    clinicPhone: r.clinicPhone != null ? String(r.clinicPhone) : undefined,
  }
}

/** Contract: GET /api/clinical/medical/dashboard */
export async function getDoctorDashboardCountsApi(): Promise<DoctorDashboardCounts> {
  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    return deriveDashboardCounts(stub().appointments.map(toAppointmentRow))
  }
  const res = await doctorApi.get('/clinical/medical/dashboard')
  const r = res.data as Record<string, unknown>
  return {
    today: Number(r.today ?? 0),
    pending: Number(r.pending ?? 0),
    inProgress: Number(r.inProgress ?? 0),
    completed: Number(r.completed ?? 0),
  }
}

export async function getDoctorAppointments(page = 1, pageSize = 50) {
  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    const items = stub().appointments.map((a) => ({ ...a }))
    return { items, total: items.length, stub: true as const }
  }
  const res = await doctorApi.get('/clinical/medical/appointments', { params: { page, pageSize } })
  const parsed = parsePagedAppointments(res.data)
  return { ...parsed, stub: false as const }
}

export async function getDoctorAppointment(bookingId: string): Promise<MedicalAppointmentDto> {
  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    return { ...stubAppointment(bookingId) }
  }
  // No dedicated GET on clinical controller — resolve from list.
  const { items } = await getDoctorAppointments(1, 50)
  const found = items.find((a) => a.id === bookingId)
  if (!found) {
    throw Object.assign(new Error('الموعد غير موجود'), {
      response: { status: 404, data: { message: 'الموعد غير موجود' } },
    })
  }
  return found
}

export async function openConsultation(bookingId: string): Promise<MedicalAppointmentDto> {
  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    const appt = stubAppointment(bookingId)
    if (isInConsultationStatus(appt.status)) return { ...appt }
    if (!isAcceptedStatus(appt.status)) {
      throw Object.assign(new Error('يمكن فتح الاستشارة للمواعيد المقبولة فقط'), {
        response: { status: 400, data: { message: 'يمكن فتح الاستشارة للمواعيد المقبولة فقط' } },
      })
    }
    appt.status = 'InConsultation'
    return { ...appt }
  }
  const res = await doctorApi.put(`/clinical/medical/appointments/${bookingId}/open`)
  return normalizeAppointment(res.data as Record<string, unknown>)
}

export async function getPatientHistory(bookingId: string): Promise<MedicalRecordDto[]> {
  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    stubAppointment(bookingId)
    return (stub().historyByBooking[bookingId] ?? []).map((r) => ({ ...r, diagnoses: [...(r.diagnoses ?? [])] }))
  }
  const res = await doctorApi.get(`/clinical/medical/appointments/${bookingId}/patient-history`)
  const data = res.data
  const list = Array.isArray(data) ? data : []
  return list.map((x) => normalizeRecord(x as Record<string, unknown>))
}

export async function saveConsultation(
  bookingId: string,
  payload: SaveClinicalConsultationPayload,
): Promise<MedicalRecordDto> {
  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    const appt = stubAppointment(bookingId)
    if (isAcceptedStatus(appt.status)) appt.status = 'InConsultation'
    if (!isInConsultationStatus(appt.status)) {
      throw Object.assign(new Error('حفظ الاستشارة متاح فقط أثناء فتح الاستشارة'), {
        response: { status: 400, data: { message: 'حفظ الاستشارة متاح فقط أثناء فتح الاستشارة' } },
      })
    }
    const existing = stub().recordsByBooking[bookingId]
    const id = existing?.id ?? newGuid()
    const diagnoses: MedicalDiagnosisDto[] = []
    if (payload.diagnosisDescription?.trim()) {
      diagnoses.push({
        id: existing?.diagnoses?.[0]?.id ?? newGuid(),
        code: payload.diagnosisCode?.trim() || '',
        description: payload.diagnosisDescription.trim(),
        isPrimary: true,
      })
    } else if (existing?.diagnoses?.length) {
      diagnoses.push(...existing.diagnoses)
    }
    const record: MedicalRecordDto = {
      id,
      bookingId,
      doctorName: appt.doctorName,
      chiefComplaint: payload.chiefComplaint ?? null,
      clinicalNotes: payload.clinicalNotes ?? null,
      symptoms: payload.symptoms ?? null,
      doctorInstructions: payload.doctorInstructions ?? null,
      followUpRecommendations: payload.followUpRecommendations ?? null,
      diagnoses,
      attachments: existing?.attachments ? [...existing.attachments] : [],
      treatments: existing?.treatments ? [...existing.treatments] : [],
      visitedAtUtc: existing?.visitedAtUtc ?? new Date().toISOString(),
    }
    stub().recordsByBooking[bookingId] = record
    return { ...record, diagnoses: [...diagnoses], attachments: [...(record.attachments ?? [])] }
  }
  const res = await doctorApi.put(`/clinical/medical/appointments/${bookingId}/consultation`, payload)
  return normalizeRecord(res.data as Record<string, unknown>)
}

export async function completeConsultation(bookingId: string): Promise<MedicalAppointmentDto> {
  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    const appt = stubAppointment(bookingId)
    if (!isInConsultationStatus(appt.status)) {
      throw Object.assign(new Error('إكمال الزيارة يتطلب حالة فتح الاستشارة'), {
        response: { status: 400, data: { message: 'إكمال الزيارة يتطلب حالة فتح الاستشارة' } },
      })
    }
    const record = stub().recordsByBooking[bookingId]
    const hasDiagnosis = Boolean(record?.diagnoses?.some((d) => d.description?.trim()))
    if (!hasDiagnosis) {
      throw Object.assign(new Error('يجب إدخال التشخيص قبل إكمال الزيارة'), {
        response: { status: 400, data: { message: 'يجب إدخال التشخيص قبل إكمال الزيارة' } },
      })
    }
    appt.status = 'Completed'
    return { ...appt }
  }
  const res = await doctorApi.put(`/clinical/medical/appointments/${bookingId}/complete`)
  return normalizeAppointment(res.data as Record<string, unknown>)
}

export async function uploadConsultationAttachment(
  recordId: string,
  file: File,
): Promise<MedicalAttachmentDto> {
  if (DOCTOR_LOGIN_USE_STUB) {
    await delay()
    const entry = Object.entries(stub().recordsByBooking).find(([, r]) => r.id === recordId)
    if (!entry) {
      throw Object.assign(new Error('السجل غير موجود'), {
        response: { status: 404, data: { message: 'السجل غير موجود' } },
      })
    }
    const [, record] = entry
    const appt = stubAppointment(record.bookingId)
    if (!isInConsultationStatus(appt.status)) {
      throw Object.assign(new Error('الرفع متاح أثناء فتح الاستشارة فقط'), {
        response: { status: 400, data: { message: 'الرفع متاح أثناء فتح الاستشارة فقط' } },
      })
    }
    const meta: MedicalAttachmentDto = {
      id: newGuid(),
      fileName: file.name,
      contentType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      downloadPath: `/api/medical/attachments/stub/download`,
    }
    record.attachments = [...(record.attachments ?? []), meta]
    return { ...meta }
  }
  const fd = new FormData()
  fd.append('file', file)
  const res = await doctorApi.post(`/clinical/medical/records/${recordId}/attachments`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  const x = res.data as Record<string, unknown>
  return {
    id: String(x.id ?? ''),
    fileName: String(x.fileName ?? file.name),
    contentType: String(x.contentType ?? file.type),
    sizeBytes: Number(x.sizeBytes ?? file.size),
    downloadPath: x.downloadPath != null ? String(x.downloadPath) : undefined,
  }
}

/** Optional: load saved record for a booking from stub or by re-saving empty — no GET record on clinical. */
export async function getConsultationRecordStubOrNull(bookingId: string): Promise<MedicalRecordDto | null> {
  if (DOCTOR_LOGIN_USE_STUB) {
    const r = stub().recordsByBooking[bookingId]
    return r ? { ...r, diagnoses: [...(r.diagnoses ?? [])], attachments: [...(r.attachments ?? [])] } : null
  }
  return null
}

export { doctorApi, DOCTOR_TOKEN_KEY }
