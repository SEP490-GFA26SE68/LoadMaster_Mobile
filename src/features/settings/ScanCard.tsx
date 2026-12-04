import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { SwitchRow } from '@/components/SwitchRow'
import { useCan } from '@/features/auth/AuthProvider'
import { useT } from '@/lib/i18n'
import { setScanVibration, useScanVibration } from '@/lib/scan-feedback'
import { useTheme } from '@/theme/theme'

/** Rung khi quét mã — chỉ vai trò có đối chiếu kiện (tài xế, nhân viên kho). */
export function ScanCard() {
  const can = useCan()
  return can('driver.operate') || can('warehouse.operate') ? <ScanVibration /> : null
}

function ScanVibration() {
  const { colors } = useTheme()
  const t = useT()
  const vibration = useScanVibration()
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('settings.scan.title')}
      </AppText>
      <SwitchRow
        label={t('settings.scan.vibrate')}
        value={vibration === 'on'}
        onChange={(on) => void setScanVibration(on ? 'on' : 'off')}
        disabled={vibration === null}
      />
      <AppText color={colors.text2}>{t('settings.scan.note')}</AppText>
    </Card>
  )
}
