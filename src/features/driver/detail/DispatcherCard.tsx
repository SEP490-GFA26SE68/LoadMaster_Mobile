import { Phone, User as UserIcon } from 'lucide-react-native'
import { Linking, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { DriverTripDetail } from '../driver-model'
import { DetailAccordion } from './DetailAccordion'

export function DispatcherCard({ dispatcher }: { readonly dispatcher: NonNullable<DriverTripDetail['dispatcher']> }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()

  const handleCall = () => {
    if (dispatcher.phone) {
      void Linking.openURL(`tel:${dispatcher.phone}`)
    }
  }

  return (
    <DetailAccordion icon={UserIcon} tone="azure" title={t('driver.detail.dispatcherInfo')} summary={dispatcher.name}>
      <View style={[styles.recipientCard, { borderColor: badgeTones.azure.border, backgroundColor: badgeTones.azure.bg }]}>
        <View style={styles.recipientInfo}>
          <AppText variant="label" color={colors.text}>
            {dispatcher.name}
          </AppText>
          <AppText color={badgeTones.azure.fg}>
            {dispatcher.phone ?? t('driver.detail.noPhone')}
          </AppText>
        </View>
        {dispatcher.phone ? (
          <Button icon={Phone} variant="secondary" style={styles.compactBtn} onPress={handleCall}>
            {t('driver.detail.dispatcherCall')}
          </Button>
        ) : null}
      </View>
    </DetailAccordion>
  )
}

const useStyles = createStyles(({ colors }) => ({
  recipientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space[2],
    backgroundColor: colors.surface,
    padding: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  recipientInfo: {
    flex: 1,
    minWidth: 140,
    gap: 2,
  },
  compactBtn: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
  },
}))
