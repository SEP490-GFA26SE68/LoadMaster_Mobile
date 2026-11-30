import { ArrowLeft, Plus } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { useT } from '@/lib/i18n'
import { colors, space } from '@/theme/tokens'

import type { PackageItem } from '../packages-model'

/** Liệt kê tối đa chừng này mã. */
const SHOWN = 10

type PackagesAddedProps = { items: readonly PackageItem[]; onAgain: () => void; back: () => void }

/** Sau khi thêm: số kiện và mã kiện vừa ghi, rồi thêm tiếp hoặc về kho kiện. */
export function PackagesAdded({ items, onAgain, back }: PackagesAddedProps) {
  const t = useT()
  const rest = items.length - SHOWN
  return (
    <Screen
      title={t('companyPackages.added.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      scroll
      footer={
        <>
          <Button icon={Plus} onPress={onAgain}>
            {t('companyPackages.added.again')}
          </Button>
          <Button variant="secondary" onPress={back}>
            {t('companyPackages.added.back')}
          </Button>
        </>
      }>
      <View accessibilityLiveRegion="polite">
        <Card>
          <AppText variant="heading" accessibilityRole="header">
            {t('companyPackages.added.count', { count: items.length })}
          </AppText>
          <AppText color={colors.text2}>{t('companyPackages.added.codes')}</AppText>
          <View style={styles.codes}>
            {items.slice(0, SHOWN).map((item) => (
              <AppText key={item.id} style={styles.code}>
                {item.packageCode}
              </AppText>
            ))}
            {rest > 0 ? <AppText color={colors.text2}>{t('companyPackages.added.more', { count: rest })}</AppText> : null}
          </View>
        </Card>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  codes: { gap: space[1] },
  code: { fontVariant: ['tabular-nums'] },
})
