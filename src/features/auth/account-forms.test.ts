import { changePasswordSchema, profileSchema } from './account-forms'

type Result = { readonly success: boolean; readonly error?: { readonly issues: readonly { readonly path: readonly PropertyKey[]; readonly message: string }[] } }

const errorsOf = (result: Result) => Object.fromEntries((result.error?.issues ?? []).map((issue) => [String(issue.path[0]), issue.message]))

describe('Thông tin cá nhân', () => {
  test('bỏ khoảng trắng thừa; số điện thoại để trống được', () => {
    expect(profileSchema.parse({ fullName: '  Phạm Quốc Dũng ', phone: ' ' })).toEqual({ fullName: 'Phạm Quốc Dũng', phone: '' })
  })

  test('họ tên bắt buộc, tối đa 150 ký tự như máy chủ', () => {
    expect(errorsOf(profileSchema.safeParse({ fullName: '   ', phone: '' }))).toEqual({ fullName: 'account.fullNameRequired' })
    expect(profileSchema.safeParse({ fullName: 'a'.repeat(150), phone: '' }).success).toBe(true)
    expect(errorsOf(profileSchema.safeParse({ fullName: 'a'.repeat(151), phone: '' }))).toEqual({ fullName: 'account.fullNameTooLong' })
  })

  test.each(['0904 567 890', '0904567890', '+84 904 567 890', '84904567890'])('nhận số %s', (phone) => {
    expect(profileSchema.safeParse({ fullName: 'A', phone }).success).toBe(true)
  })

  test.each(['0904', 'số của tôi', '0904 567 89a', '+', '0904 567 890 0904 567 890', '0104 567 890'])('từ chối "%s"', (phone) => {
    expect(errorsOf(profileSchema.safeParse({ fullName: 'A', phone }))).toEqual({ phone: 'account.phoneInvalid' })
  })
})

describe('Đổi mật khẩu', () => {
  const valid = { currentPassword: 'cu', newPassword: 'MatKhauMoi1', confirmPassword: 'MatKhauMoi1' }

  test('đủ ba ô, mật khẩu mới từ 8 ký tự, nhập lại phải khớp', () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true)
    expect(errorsOf(changePasswordSchema.safeParse({ ...valid, currentPassword: '' }))).toEqual({ currentPassword: 'account.currentPasswordRequired' })
    expect(errorsOf(changePasswordSchema.safeParse({ ...valid, newPassword: 'ngan', confirmPassword: 'ngan' }))).toEqual({
      newPassword: 'account.passwordLength',
    })
    expect(errorsOf(changePasswordSchema.safeParse({ ...valid, confirmPassword: 'khac' }))).toEqual({ confirmPassword: 'account.passwordMismatch' })
  })
})
