/** Company ownership — keep product name HAJIZ. */
export const PRODUCT_NAME = 'HAJIZ'
export const PRODUCT_NAME_AR = 'حاجز'

export const COMPANY_NAME_AR = 'شركة الصرح التقني'
export const COMPANY_NAME_EN = 'Al-Sarh Technical Company'

export const COPYRIGHT_AR = '© 2026 شركة الصرح التقني. جميع الحقوق محفوظة.'
export const COPYRIGHT_EN = '© 2026 Al-Sarh Technical Company. All Rights Reserved.'

export function copyrightFor(locale: 'ar' | 'en'): string {
  return locale === 'ar' ? COPYRIGHT_AR : COPYRIGHT_EN
}

export function companyFor(locale: 'ar' | 'en'): string {
  return locale === 'ar' ? COMPANY_NAME_AR : COMPANY_NAME_EN
}

/** Portal login path on the same admin/web host (no new domain). */
export const DOCTOR_PORTAL_LOGIN_PATH = '/doctor/login'
