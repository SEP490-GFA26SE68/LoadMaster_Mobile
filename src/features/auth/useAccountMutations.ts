import { useMutation } from '@tanstack/react-query'

import { changeMyPassword, updateMyProfile, type ChangePasswordInput } from './account-api'
import type { ProfileValues } from './account-forms'
import { useAuth } from './AuthProvider'

/** Sửa họ tên, số điện thoại của mình; lưu xong thì phiên đang mở dùng ngay tên mới. */
export function useUpdateMyProfile() {
  const { updateUser } = useAuth()
  return useMutation({
    mutationFn: (values: ProfileValues) => updateMyProfile({ fullName: values.fullName, phoneNumber: values.phone }),
    onSuccess: (_result, values) => updateUser({ fullName: values.fullName, phone: values.phone }),
  })
}

/** Đổi mật khẩu khi còn nhớ mật khẩu đang dùng. Không đổi dữ liệu nào app đang đọc. */
export function useChangeMyPassword() {
  return useMutation({ mutationFn: (input: ChangePasswordInput) => changeMyPassword(input) })
}
