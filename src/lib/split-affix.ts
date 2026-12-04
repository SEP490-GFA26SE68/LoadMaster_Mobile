/** Một số đã định dạng tách làm ba phần: ký hiệu trước số, phần số, đơn vị sau số. */
export type AffixParts = { readonly prefix: string; readonly number: string; readonly suffix: string }

// Phần số: dấu âm (tuỳ chọn), chữ số và các dấu nhóm / thập phân / khoảng trắng hẹp ở giữa — luôn bắt đầu và kết thúc bằng chữ số
const NUMBER = /[-−]?\d(?:[\d.,   ]*\d)?/

/**
 * Tách chuỗi số đã định dạng theo ngôn ngữ ("13.088.000 ₫", "₫13,088,000", "8.480 kg", "1.947,5 kg") thành ký hiệu / số / đơn vị, để màn
 * vẽ đơn vị nhỏ và nhạt hơn số. Khoảng trắng giữa số và đơn vị bị bỏ: chỗ vẽ tự chừa khoảng. Chuỗi không có chữ số thì cả chuỗi là `number`.
 */
export function splitAffix(formatted: string): AffixParts {
  const match = NUMBER.exec(formatted)
  if (match === null) return { prefix: '', number: formatted, suffix: '' }
  const start = match.index
  const end = start + match[0].length
  return { prefix: formatted.slice(0, start).trim(), number: match[0], suffix: formatted.slice(end).trim() }
}
