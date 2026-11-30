import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { useT } from '@/lib/i18n'
import { space } from '@/theme/tokens'

/** Thẻ của trang Thông tin cá nhân: tiêu đề, phần phụ cùng hàng (nút sửa, chip), rồi nội dung. */
export function ProfileCard({ title, action, children }: { readonly title: string; readonly action?: ReactNode; readonly children: ReactNode }) {
  return (
    <Card>
      <View style={styles.head}>
        <AppText variant="heading" accessibilityRole="header" style={styles.flex}>
          {title}
        </AppText>
        {action}
      </View>
      {children}
    </Card>
  )
}

type FormActionsProps = {
  readonly saveLabel: string
  readonly pending: boolean
  readonly onCancel: () => void
  readonly onSave: () => void
}

/** Hai nút cuối form: bỏ chữ đang nhập, và lưu (nút chính duy nhất của trang lúc đang sửa). */
export function FormActions({ saveLabel, pending, onCancel, onSave }: FormActionsProps) {
  const t = useT()
  return (
    <View style={styles.actions}>
      <Button variant="secondary" style={styles.flex} disabled={pending} onPress={onCancel}>
        {t('account.cancel')}
      </Button>
      <Button style={styles.flex} loading={pending} onPress={onSave}>
        {saveLabel}
      </Button>
    </View>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  actions: { flexDirection: 'row', gap: space[2], paddingTop: space[2] },
  flex: { flex: 1 },
})
