const DIACRITICS = /\p{Mn}/gu
const UNSAFE = /[^A-Za-z0-9_-]+/g

/** Tên tệp PDF nhãn từ mã kiện hay mã chuyến: bỏ dấu, ký tự lạ thành gạch nối. */
export function labelFileName(stem: string): string {
  const safe = stem
    .normalize('NFD')
    .replace(DIACRITICS, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(UNSAFE, '-')
    .replace(/^-+|-+$/g, '')
  return safe === '' ? 'nhan.pdf' : `nhan-${safe}.pdf`
}
