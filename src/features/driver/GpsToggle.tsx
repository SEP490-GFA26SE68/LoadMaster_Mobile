import { TriangleAlert } from 'lucide-react-native'
import { Linking, Pressable, Switch, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { dataErrorMessage, useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, TOUCH } from '@/theme/tokens'

import type { DeviceLocationState } from './gps-session'

/**
 * Công tắc "Dùng GPS thật" trên màn điểm giao khi chuyến Đang vận chuyển (như `DriverGpsToggle` của web). Một hàng 56 px: nhãn, nhãn nguồn
 * vị trí ("GPS" khi đang gửi; "Mô phỏng" khi không — chỉ với kho mẫu, nơi có xe mô phỏng) và công tắc; cả hàng là một công tắc cho trình đọc
 * màn hình. Dưới là một dòng trạng thái — đang chờ quyền, đã gửi lúc nào, đang thử gửi lại, hoặc vì sao đã tắt (icon hổ phách và chữ, không ô màu) — kèm nút mở Cài đặt khi thiếu quyền hay
 * định vị tắt. Đang gửi thì thêm một câu nói app có gửi cả khi khoá màn hình không. Với kho mẫu có thêm câu nói vị trí chỉ lưu trên máy này. Hook GPS nằm ở màn cha (`StopView`) để bản đồ dùng cùng điểm, không POST hai lần.
 */
export function GpsToggle({
  localOnly,
  enabled,
  state,
  background,
  toggle,
}: {
  localOnly: boolean
  enabled: boolean
  state: DeviceLocationState
  background: boolean
  toggle: (next: boolean) => void
}) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const active = state.status === 'active'
  const sending = active || state.status === 'retrying'
  return (
    <Card accessibilityLabel={t('driver.gps.title')} style={styles.card}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={t('driver.gps.toggle')}
        accessibilityState={{ checked: enabled }}
        onPress={() => toggle(!enabled)}
        style={styles.row}>
        <AppText variant="heading" style={styles.flex}>
          {t('driver.gps.toggle')}
        </AppText>
        {active || localOnly ? (
          <View>
            <Chip tone={active ? 'success' : 'neutral'} label={t(`driver.gps.sources.${active ? 'GPS' : 'SIMULATED'}`)} />
          </View>
        ) : null}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Switch
            value={enabled}
            onValueChange={toggle}
            trackColor={{ false: colors.switchOff, true: colors.switchOn }}
            thumbColor={colors.switchThumb}
            ios_backgroundColor={colors.switchOff}
          />
        </View>
      </Pressable>
      <GpsStatus state={state} localOnly={localOnly} />
      {sending ? <AppText color={colors.text3}>{t(background ? 'driver.gps.inBackground' : 'driver.gps.inForeground')}</AppText> : null}
      {localOnly ? <AppText color={colors.text3}>{t('driver.gps.localOnly')}</AppText> : null}
    </Card>
  )
}

/** Dòng trạng thái của GPS thật; chưa bật lần nào thì không có dòng nào. Đổi trạng thái thì trình đọc màn hình đọc. */
function GpsStatus({ state, localOnly }: { state: DeviceLocationState; localOnly: boolean }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  if (state.status === 'off' && state.reason === undefined) return null
  if (state.status !== 'off') {
    return (
      <AppText color={colors.text2} accessibilityLiveRegion="polite">
        {state.status === 'requesting'
          ? t('driver.gps.requesting')
          : state.status === 'retrying'
            ? t('driver.gps.retrying')
            : t('driver.gps.sent', { time: format.time(state.sentAt) })}
      </AppText>
    )
  }
  const reason = state.reason ?? 'user'
  const sentence = reason === 'error' ? t('driver.gps.stopped.error', { message: dataErrorMessage(state.error, t) }) : t(`driver.gps.stopped.${reason}`)
  const message = localOnly ? `${sentence} ${t('driver.gps.simulated')}` : sentence
  if (reason === 'user') {
    return (
      <AppText color={colors.text2} accessibilityLiveRegion="polite">
        {message}
      </AppText>
    )
  }
  return (
    <View style={styles.warning} accessibilityLiveRegion="polite">
      <View style={styles.warningLine}>
        <TriangleAlert color={badgeTones.warning.fg} size={20} strokeWidth={1.5} style={styles.icon} />
        <AppText variant="label" style={styles.flex}>
          {message}
        </AppText>
      </View>
      {reason === 'denied' || reason === 'servicesOff' ? (
        <Button variant="secondary" onPress={() => void Linking.openSettings()}>
          {t('driver.gps.openSettings')}
        </Button>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(() => ({
  card: { gap: space[1], paddingTop: 0 },
  row: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  flex: { flex: 1 },
  // Lý do GPS đã tắt: icon hổ phách và chữ, không ô màu trong thẻ
  warning: { gap: space[2], paddingTop: space[1] },
  warningLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  icon: { marginTop: 2, flexShrink: 0 },
}))
