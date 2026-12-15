export function supported(code?: string | null): code is 'en' | 'ru' | 'uk' {
  return code === 'ru' || code === 'uk' || code === 'en';
}

export function deviceLanguage(code?: string | null) {
  return supported(code) ? code : 'en';
}
