import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { MAX_LABELS } from '../packages-model'

import { LabelButton } from './LabelButton'

/** Chân màn Kho kiện lúc đang chọn kiện: in nhãn của các kiện đã chọn, hoặc thôi chọn. */
export function SelectionFooter({ selected, onStop }: { selected: readonly string[]; onStop: () => void }) {
  const { colors } = useTheme()
  const t = useT()
  const count = selected.length
  return (
    <>
      <View accessibilityLiveRegion="polite">
        {count === 0 ? <AppText color={colors.text2}>{t('companyPackages.select.none')}</AppText> : null}
        {count >= MAX_LABELS ? <AppText color={colors.text2}>{t('companyPackages.select.full', { max: MAX_LABELS })}</AppText> : null}
      </View>
      <LabelButton variant="primary" source={{ packageIds: selected }} fileStem={`${count}-kien`} disabled={count === 0}>
        {t('companyPackages.labels.printCount', { count })}
      </LabelButton>
      <Button variant="secondary" onPress={onStop}>
        {t('companyPackages.select.stop')}
      </Button>
    </>
  )
}
