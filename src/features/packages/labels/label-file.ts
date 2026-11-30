const DIACRITICS = /\p{Mn}/gu
/** Chữ đ, Đ (không tách dấu được bằng NFD). */
const SMALL_D = String.fromCodePoint(0x111)
const CAPITAL_D = String.fromCodePoint(0x110)
const UNSAFE = /[^A-Za-z0-9_-]+/g

/** Tên tệp PDF nhãn từ mã kiện hay mã chuyến: bỏ dấu, ký tự lạ thành gạch nối. */
export function labelFileName(stem: string): string {
  const safe = stem
    .normalize('NFD')
    .replace(DIACRITICS, '')
    .replaceAll(SMALL_D, 'd')
    .replaceAll(CAPITAL_D, 'D')
    .replace(UNSAFE, '-')
    .replace(/^-+|-+$/g, '')
  return safe === '' ? 'nhan.pdf' : `nhan-${safe}.pdf`
}
