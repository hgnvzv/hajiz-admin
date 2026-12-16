import { numberOf, valueOf } from '@/utils/admin'

export type DoctorCatalogRow = Record<string, unknown> & {
  id: string
  fullName: string
  photoUrl: string | null
  professionalTitle: string | null
  yearsOfExperience: number | null
  degree: string | null
  consultationFee: number | null
  isActive: boolean | null
  hasLoginAccount: boolean | null
  hasClinicalPin: boolean | null
  portalLoginUrl: string | null
  specialtyNamesAr: string[]
  specialtyIds: string[]
  phone: string | null
  domainType: unknown
  clinicName: string | null
  address: string | null
  city: string | null
  areaName: string | null
  biography: string | null
  biographyAr: string | null
  defaultAppointmentDurationMinutes: number | null
  acceptsNewPatients: boolean | null
  avgRating: number | null
  totalReviews: number | null
  homeBusinessId: string | null
  affiliations: Record<string, unknown>[]
}

function firstValue(row: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) return row[key]
  }
  return undefined
}

function optionalText(row: Record<string, unknown>, keys: string[]): string | null {
  const value = valueOf(row, keys, '')
  return value.trim() ? value.trim() : null
}

function optionalBool(row: Record<string, unknown>, keys: string[]): boolean | null {
  const value = firstValue(row, keys)
  if (typeof value === 'boolean') return value
  if (value === 1 || value === '1' || value === 'true' || value === 'True') return true
  if (value === 0 || value === '0' || value === 'false' || value === 'False') return false
  return null
}

function optionalNumber(row: Record<string, unknown>, keys: string[]): number | null {
  if (firstValue(row, keys) === undefined) return null
  const n = numberOf(row, keys, Number.NaN)
  return Number.isNaN(n) ? null : n
}

function stringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>
        return optionalText(rec, ['nameAr', 'NameAr', 'name', 'Name', 'specialtyName']) ?? ''
      }
      return ''
    })
    .filter(Boolean)
}

function idList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw.map((item) => String(item ?? '').trim()).filter(Boolean)
}

function affiliationList(raw: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
}

/** Map public catalog doctor cards / profile payloads without inventing missing fields. */
export function mapDoctorCatalogRow(raw: unknown): DoctorCatalogRow {
  const row = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const specialtyNamesAr = stringList(
    firstValue(row, ['specialtyNamesAr', 'SpecialtyNamesAr', 'specialtyNames', 'SpecialtyNames', 'specialties', 'Specialties']),
  )
  const fallbackSpecialty = optionalText(row, ['specialtyName', 'SpecialtyName'])
  if (!specialtyNamesAr.length && fallbackSpecialty) specialtyNamesAr.push(fallbackSpecialty)

  return {
    ...row,
    id: optionalText(row, ['id', 'Id', 'doctorProfileId', 'DoctorProfileId']) ?? '',
    fullName: optionalText(row, ['fullName', 'FullName', 'nameAr', 'NameAr', 'name', 'Name']) ?? '',
    photoUrl: optionalText(row, ['photoUrl', 'PhotoUrl', 'imageUrl', 'ImageUrl']),
    professionalTitle: optionalText(row, ['professionalTitle', 'ProfessionalTitle']),
    yearsOfExperience: optionalNumber(row, ['yearsOfExperience', 'YearsOfExperience']),
    degree: optionalText(row, ['degree', 'Degree']),
    consultationFee: optionalNumber(row, ['consultationFee', 'ConsultationFee']),
    isActive: optionalBool(row, ['isActive', 'IsActive']),
    hasLoginAccount: optionalBool(row, ['hasLoginAccount', 'HasLoginAccount']),
    hasClinicalPin: optionalBool(row, ['hasClinicalPin', 'HasClinicalPin']),
    portalLoginUrl: optionalText(row, ['portalLoginUrl', 'PortalLoginUrl']),
    specialtyNamesAr,
    specialtyIds: idList(firstValue(row, ['specialtyIds', 'SpecialtyIds'])),
    phone: optionalText(row, ['phone', 'Phone', 'phoneNumber', 'PhoneNumber']),
    domainType: firstValue(row, ['domainType', 'DomainType', 'businessDomainType', 'BusinessDomainType']) ?? null,
    clinicName: optionalText(row, ['clinicName', 'ClinicName']),
    address: optionalText(row, ['address', 'Address']),
    city: optionalText(row, ['city', 'City']),
    areaName: optionalText(row, ['areaName', 'AreaName']),
    biography: optionalText(row, ['biography', 'Biography']),
    biographyAr: optionalText(row, ['biographyAr', 'BiographyAr']),
    defaultAppointmentDurationMinutes: optionalNumber(row, [
      'defaultAppointmentDurationMinutes',
      'DefaultAppointmentDurationMinutes',
    ]),
    acceptsNewPatients: optionalBool(row, ['acceptsNewPatients', 'AcceptsNewPatients']),
    avgRating: optionalNumber(row, ['avgRating', 'AvgRating']),
    totalReviews: optionalNumber(row, ['totalReviews', 'TotalReviews']),
    homeBusinessId: optionalText(row, ['homeBusinessId', 'HomeBusinessId']),
    affiliations: affiliationList(firstValue(row, ['affiliations', 'Affiliations', 'clinics', 'Clinics'])),
  }
}

export function specialtyText(row: { specialtyNamesAr?: string[] } | Record<string, unknown>, empty = '—'): string {
  const names = Array.isArray(row.specialtyNamesAr)
    ? row.specialtyNamesAr.map((s) => String(s).trim()).filter(Boolean)
    : []
  return names.length ? names.join('، ') : empty
}

export function doctorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '؟'
  const letters = parts.slice(0, 2).map((part) => part[0] ?? '')
  return letters.join('')
}
