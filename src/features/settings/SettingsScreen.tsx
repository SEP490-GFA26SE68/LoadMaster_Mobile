import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { IconButton } from '@/components/IconButton'
import { LanguageSwitch } from '@/components/LanguageSwitch'
import { Screen } from '@/components/Screen'
import { dataConfig, FEATURES } from '@/data/config'
import { AppLockCard } from '@/features/app-lock/AppLockCard'
import { PushCard } from '@/features/push/PushCard'
import { useFormat, useT } from '@/lib/i18n'
import { webUrl as configuredWebUrl } from '@/lib/web-url'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { HelpCard } from './HelpCard'
import { PermissionsCard } from './PermissionsCard'
import { ScanCard } from './ScanCard'
import { ThemeCard } from './ThemeCard'

/**
 * Trang Cài đặt (mở từ Tài khoản): ngôn ngữ, giao diện sáng / tối, quyền của máy và rung khi quét theo vai trò, thông báo đẩy (khi máy chủ gửi), khoá ứng dụng,
 * trang pháp lý và Hỏi đáp ở bản web (có khi khai `EXPO_PUBLIC_WEB_URL`), phiên bản app; bản phát triển thêm nguồn dữ liệu. `webUrl` chỉ truyền trong test.
 */
export function SettingsScreen({ webUrl = configuredWebUrl }: { readonly webUrl?: string | null } = {}) {
  const { colors } = useTheme()
  const t = useT()
  const router = useRouter()
  return (
    <Screen
      title={t('settings.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={() => router.back()} />}
      scroll>
      <Card>
        <AppText variant="heading" accessibilityRole="header">
          {t('language.label')}
        </AppText>
        <LanguageSwitch />
      </Card>
      <ThemeCard />
      <PermissionsCard />
      <ScanCard />
      <PushCard />
      <AppLockCard />
      {webUrl === null ? null : <HelpCard webUrl={webUrl} />}
      <Card>
        <View style={styles.row}>
          <AppText color={colors.text2}>{t('settings.version')}</AppText>
          <AppText variant="label">{Constants.expoConfig?.version ?? '--'}</AppText>
        </View>
      </Card>
      {__DEV__ ? <DataSourceCard /> : null}
    </Screen>
  )
}

/** App đang đọc kho mẫu hay máy chủ nào — cho người phát triển; người dùng cuối không có thẻ này. */
function DataSourceCard() {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const url = dataConfig.apiUrl ?? ''
  const onHttp = FEATURES.filter((feature) => dataConfig.sources[feature] === 'http')
  const text =
    dataConfig.mode === 'mock'
      ? t('settings.dataSource.mock')
      : dataConfig.mode === 'http'
        ? t('settings.dataSource.http', { url })
        : t('settings.dataSource.mixed', { url, features: format.list(onHttp) })
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('settings.dataSource.title')}
      </AppText>
      <AppText color={colors.text2}>{text}</AppText>
    </Card>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[4] },
})
