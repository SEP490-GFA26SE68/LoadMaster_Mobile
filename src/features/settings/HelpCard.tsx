import { ExternalLink } from 'lucide-react-native'
import { useState } from 'react'
import { Linking, Pressable } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Card } from '@/components/Card'
import { useLocale, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

/** Đường dẫn của bản web, theo ngôn ngữ đang chọn. Neo của trang đứng sau tham số. */
const PAGES = [
  { key: 'privacy', path: '/chinh-sach-bao-mat', anchor: '' },
  { key: 'terms', path: '/dieu-khoan-su-dung', anchor: '' },
  { key: 'faq', path: '/gioi-thieu', anchor: '#hoi-dap' },
] as const

/** Trang pháp lý và Hỏi đáp nằm ở bản web: app mở trình duyệt, không chép nội dung. */
export function HelpCard({ webUrl }: { readonly webUrl: string }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const { locale } = useLocale()
  const [failed, setFailed] = useState(false)
  const open = (url: string) => {
    setFailed(false)
    Linking.openURL(url).catch(() => setFailed(true))
  }
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('settings.help.title')}
      </AppText>
      {failed ? <Banner tone="danger">{t('settings.help.openFailed')}</Banner> : null}
      {PAGES.map(({ key, path, anchor }) => (
        <Pressable
          key={key}
          accessibilityRole="link"
          accessibilityLabel={t(`settings.help.${key}`)}
          accessibilityHint={t('settings.help.opensBrowser')}
          onPress={() => open(`${webUrl}${path}?lang=${locale}${anchor}`)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <AppText variant="label" style={styles.label}>
            {t(`settings.help.${key}`)}
          </AppText>
          <ExternalLink color={colors.text3} size={20} strokeWidth={1.5} />
        </Pressable>
      ))}
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: TOUCH,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    borderRadius: radius.sm,
  },
  pressed: { backgroundColor: colors.surface },
  label: { flex: 1 },
}))
