import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Screen } from '@/components/Screen'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { VehiclePresenceCheck } from '../presence/VehiclePresenceCheck'
import { SessionExitButton } from '../SessionExitButton'
import { useLeaveSession } from '../useLeaveSession'
import type { ServerLoadingSession } from '../warehouse-server-model'

/**
 * Phiên máy chủ đã xếp xong, chuyến chờ tài xế xuất phát (như `ServerLoadingFinished` của web): tiêu đề và số kiện hỏng bỏ lại kho trên dải
 * trời (`hero`, như màn Xếp xong của kho mẫu). Chân
 * màn: "Về danh sách chuyến" là nút chính duy nhất. Dưới thẻ là khối xác nhận xe có ở kho xuất phát (`VehiclePresenceCheck`), vì tài xế chỉ
 * xuất phát được khi xe đã được ghi nhận ở đó. Máy chủ không trả tuyến, ngày chạy, số kiện theo điểm giao của phiên: màn không vẽ
 * các phần đó.
 */
export function ServerFinishedView({ session }: { session: ServerLoadingSession }) {
  const { colors } = useTheme()
  const t = useT()
  const leave = useLeaveSession()
  const damaged = Object.values(session.outcomes).filter((outcome) => outcome === 'damaged').length
  const description = t('serverWarehouse.session.finishedDescription')

  return (
    <Screen
      title={session.code}
      leading={<SessionExitButton />}
      hero={
        <View style={styles.hero}>
          <AppText variant="title" color={colors.skyText} accessibilityRole="header">
            {t('serverWarehouse.session.finishedTitle', { code: session.code })}
          </AppText>
          <AppText color={colors.skyText2}>
            {damaged > 0 ? `${description} ${t('serverWarehouse.session.finishedDamaged', { count: damaged })}` : description}
          </AppText>
        </View>
      }
      scroll
      footer={<Button onPress={leave}>{t('warehouse.backToList')}</Button>}>
      <VehiclePresenceCheck session={session} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  hero: { gap: space[2] },
})
