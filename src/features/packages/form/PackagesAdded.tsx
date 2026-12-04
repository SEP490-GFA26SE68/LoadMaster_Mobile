import { ArrowLeft, Plus } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { LabelButton } from '../labels/LabelButton'
import { useCanPrintLabels } from '../labels/useLabelPdf'
import { MAX_LABELS, type PackageItem } from '../packages-model'

/** Liệt kê tối đa chừng này mã. */
const SHOWN = 10

type PackagesAddedProps = { items: readonly PackageItem[]; onAgain: () => void; back: () => void }

/**
 * Sau khi thêm: số kiện và mã kiện vừa ghi, rồi in nhãn của chúng (nút chính khi nguồn dựng được nhãn), thêm tiếp hoặc về kho kiện. Quá số
 * nhãn của một lần in thì không có nút in, màn nói in từng phần ở kho kiện.
 */
export function PackagesAdded({ items, onAgain, back }: PackagesAddedProps) {
  const { colors } = useTheme()
  const t = useT()
  const canPrint = useCanPrintLabels()
  const printable = canPrint && items.length <= MAX_LABELS
  const rest = items.length - SHOWN
  return (
    <Screen
      title={t('companyPackages.added.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      scroll
      footer={
        <>
          {printable ? (
            <LabelButton variant="primary" source={{ packageIds: items.map((item) => item.id) }} fileStem={`${items.length}-kien`}>
              {t('companyPackages.labels.printCount', { count: items.length })}
            </LabelButton>
          ) : null}
          <Button variant={printable ? 'secondary' : 'primary'} icon={Plus} onPress={onAgain}>
            {t('companyPackages.added.again')}
          </Button>
          <Button variant="secondary" onPress={back}>
            {t('companyPackages.added.back')}
          </Button>
        </>
      }>
      <View accessibilityLiveRegion="polite" style={styles.result}>
        <Card>
          <AppText variant="heading" accessibilityRole="header">
            {t('companyPackages.added.count', { count: items.length })}
          </AppText>
          <AppText color={colors.text2}>{t('companyPackages.added.codes')}</AppText>
          <View style={styles.codes}>
            {items.slice(0, SHOWN).map((item) => (
              <AppText key={item.id} font="mono" style={styles.code}>
                {item.packageCode}
              </AppText>
            ))}
            {rest > 0 ? <AppText color={colors.text2}>{t('companyPackages.added.more', { count: rest })}</AppText> : null}
          </View>
        </Card>
        {canPrint && !printable ? (
          <AppText color={colors.text2}>{t('companyPackages.added.tooManyLabels', { max: MAX_LABELS })}</AppText>
        ) : null}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  result: { gap: space[3] },
  codes: { gap: space[1] },
  code: { fontVariant: ['tabular-nums'] },
})
