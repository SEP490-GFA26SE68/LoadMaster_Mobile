import { createTranslator } from '@/lib/i18n'

import { replyFormSchema, supportErrorText, ticketFormSchema } from './support-form'

const t = createTranslator('vi')
const VALID = { kind: 'TECHNICAL', title: 'Không quét được mã QR', description: 'Camera mở nhưng không nhận nhãn.' }

function errorsOf(values: object): Record<string, string | undefined> {
  const result = ticketFormSchema.safeParse(values)
  if (result.success) return {}
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), supportErrorText(t, issue.message)]))
}

describe('form gửi yêu cầu', () => {
  test('đủ dữ liệu thì qua, bỏ khoảng trắng hai đầu', () => {
    expect(ticketFormSchema.parse({ ...VALID, title: '  Không quét được mã QR ', description: ' a ' })).toEqual({ ...VALID, description: 'a' })
  })

  test('chỉ hai loại người dùng tự chọn', () => {
    expect(ticketFormSchema.safeParse({ ...VALID, kind: 'BILLING' }).success).toBe(true)
    expect(ticketFormSchema.safeParse({ ...VALID, kind: 'TRIAL_ACCOUNT_UNLOCK' }).success).toBe(false)
  })

  test('thiếu tiêu đề, mô tả', () => {
    expect(errorsOf({ ...VALID, title: '   ', description: '' })).toEqual({ title: 'Nhập tiêu đề', description: 'Nhập mô tả' })
  })

  test('tiêu đề quá 120 ký tự, mô tả quá 2.000 ký tự', () => {
    expect(errorsOf({ ...VALID, title: 'a'.repeat(120), description: 'a'.repeat(2000) })).toEqual({})
    expect(errorsOf({ ...VALID, title: 'a'.repeat(121), description: 'a'.repeat(2001) })).toEqual({
      title: 'Tiêu đề tối đa 120 ký tự',
      description: 'Tối đa 2.000 ký tự',
    })
  })
})

describe('form trả lời', () => {
  const errorOf = (text: string) => supportErrorText(t, replyFormSchema.safeParse({ text }).error?.issues[0]?.message)

  test('bắt buộc, tối đa 2.000 ký tự', () => {
    expect(errorOf('  ')).toBe('Nhập nội dung trả lời')
    expect(errorOf('a'.repeat(2001))).toBe('Tối đa 2.000 ký tự')
    expect(errorOf('a'.repeat(2000))).toBeUndefined()
  })
})
