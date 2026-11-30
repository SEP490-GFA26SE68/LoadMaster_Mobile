import { z } from 'zod'

import type { MessageKey } from '@/lib/i18n'

import { MIN_PASSWORD_LENGTH } from './sign-in-form'

/** Câu lỗi của schema là key từ điển: màn dịch khi hiện (`fieldErrorText`). */
const message = (key: MessageKey) => ({ message: key })

/** Cột họ tên của máy chủ dài nhất 150 ký tự. */
const MAX_FULL_NAME_LENGTH = 150

/** Số di động Việt Nam, đầu 0 hoặc 84 / +84, không khoảng trắng. */
const PHONE_PATTERN = /^(0|\+?84)[35789]\d{8}$/

/** Thông tin người dùng tự sửa được. Số điện thoại để trống được; khoảng trắng giữa các nhóm số không tính. */
export const profileSchema = z.object({
  fullName: z.string().trim().min(1, message('account.fullNameRequired')).max(MAX_FULL_NAME_LENGTH, message('account.fullNameTooLong')),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || PHONE_PATTERN.test(value.replace(/\s+/g, '')), message('account.phoneInvalid')),
})

export type ProfileValues = z.infer<typeof profileSchema>

/** Đổi mật khẩu khi còn nhớ mật khẩu đang dùng. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, message('account.currentPasswordRequired')),
    newPassword: z.string().min(MIN_PASSWORD_LENGTH, message('account.passwordLength')),
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, { path: ['confirmPassword'], ...message('account.passwordMismatch') })

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>
