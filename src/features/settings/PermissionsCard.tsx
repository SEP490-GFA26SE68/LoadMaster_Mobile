import { Linking, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useCan } from '@/features/auth/AuthProvider'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, TOUCH } from '@/theme/tokens'

import { useDevicePermissions } from './useDevicePermissions'

/** Quyền của máy mà vai trò này dùng tới: tài xế camera và vị trí, nhân viên kho camera. Vai trò không dùng quyền nào thì không có thẻ. */
export function PermissionsCard() {
  const can = useCan()
  const usesLocation = can('driver.operate')
  const usesCamera = usesLocation || can('warehouse.operate')
  return usesCamera ? <Permissions usesLocation={usesLocation} /> : null
}

function Permissions({ usesLocation }: { readonly usesLocation: boolean }) {
  const t = useT()
  const { camera, location } = useDevicePermissions()
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('settings.permissions.title')}
      </AppText>
      <PermissionRow name={t('settings.permissions.camera')} use={t('settings.permissions.cameraUse')} granted={camera} />
      {usesLocation ? <PermissionRow name={t('settings.permissions.location')} use={t('settings.permissions.locationUse')} granted={location} /> : null}
      <Button variant="secondary" onPress={() => void Linking.openSettings()}>
        {t('settings.permissions.openSettings')}
      </Button>
    </Card>
  )
}

function PermissionRow({ name, use, granted }: { readonly name: string; readonly use: string; readonly granted: boolean | null }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const status = granted === null ? null : t(granted ? 'settings.permissions.granted' : 'settings.permissions.denied')
  return (
    <View accessible accessibilityLabel={status === null ? name : `${name}: ${status}`} accessibilityHint={use} style={styles.row}>
      <View style={styles.text}>
        <AppText variant="label">{name}</AppText>
        <AppText variant="meta" color={colors.text3}>
          {use}
        </AppText>
      </View>
      {status === null ? null : <Chip tone={granted ? 'success' : 'warning'} label={status} />}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: TOUCH,
    paddingTop: space[3],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  text: { flex: 1, gap: space[1] },
}))
