import { Phone } from 'lucide-react-native'
import { Linking, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripDetail } from '../driver-model'
import { DetailAccordion } from './DetailAccordion'

/** Điều phối viên phụ trách chuyến: tên, số điện thoại và nút gọi — chữ thường trong thẻ, không khung màu. */
export function DispatcherCard({ dispatcher }: { readonly dispatcher: NonNullable<DriverTripDetail['dispatcher']> }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const { phone } = dispatcher

  return (
    <DetailAccordion title={t('driver.detail.dispatcherInfo')} summary={dispatcher.name}>
      <View style={styles.body}>
        <View style={styles.info}>
          <AppText variant="label">{dispatcher.name}</AppText>
          <AppText color={colors.text2}>{phone ?? t('driver.detail.noPhone')}</AppText>
        </View>
        {phone === undefined || phone === '' ? null : (
          <Button icon={Phone} variant="secondary" onPress={() => void Linking.openURL(`tel:${phone}`)}>
            {t('driver.detail.dispatcherCall')}
          </Button>
        )}
      </View>
    </DetailAccordion>
  )
}

const useStyles = createStyles(() => ({
  body: { gap: space[3] },
  info: { gap: 2 },
}))
