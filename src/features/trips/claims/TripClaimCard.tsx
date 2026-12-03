import { useRouter } from 'expo-router'
import { ChevronRight } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space } from '@/theme/tokens'

import { tripDetailPath } from '../trip-routes'
import type { PendingTripClaim } from './trip-claims-model'

/** Một phiếu xin chuyến: chuyến được xin, tài xế xin, lời nhắn và giờ gửi. Cả thẻ là một nút mở chi tiết chuyến đó. */
export function TripClaimCard({ claim }: { readonly claim: PendingTripClaim }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const moment = (iso: string) => ({ time: format.time(iso), date: format.date(iso) })
  const name = claim.tripName ?? t('tripClaims.unnamedTrip')
  const departure = claim.departureAt === null ? t('tripClaims.departureUnknown') : t('tripClaims.departureAt', moment(claim.departureAt))
  const origin = t('tripClaims.origin', { name: claim.origin ?? t('tripClaims.originUnknown') })
  const stops = t('tripClaims.stopCount', { count: claim.stopCount })
  const phone = claim.driverPhone ?? t('tripClaims.noPhone')
  const note = claim.note === null ? null : t('tripClaims.note', { note: claim.note })
  const sent = t('tripClaims.sentAt', moment(claim.sentAt))
  const spoken = [claim.tripId, name, departure, origin, stops, claim.driverName, phone, ...(note === null ? [] : [note]), sent]

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken.join(', ')}
      accessibilityHint={t('tripClaims.openHint')}
      onPress={() => router.push(tripDetailPath(claim.tripId))}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.body}>
        <View>
          <AppText variant="label" color={colors.text2} font="mono" style={styles.code}>
            {claim.tripId}
          </AppText>
          <AppText variant="heading">{name}</AppText>
        </View>
        <View>
          <AppText>{departure}</AppText>
          <AppText>{origin}</AppText>
          <AppText>{stops}</AppText>
        </View>
        <View>
          <AppText color={colors.text3}>{t('tripClaims.driver')}</AppText>
          <AppText variant="label">{claim.driverName}</AppText>
          <AppText color={claim.driverPhone === null ? colors.text3 : colors.text}>{phone}</AppText>
        </View>
        {note === null ? null : <AppText>{note}</AppText>}
        <AppText color={colors.text3}>{sent}</AppText>
      </View>
      <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
    </Pressable>
  )
}

const useStyles = createStyles(({ colors }) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    ...shadow.card,
  },
  pressed: { backgroundColor: colors.surface, borderColor: colors.lineStrong },
  body: { flex: 1, gap: space[3] },
  code: { fontVariant: ['tabular-nums'] },
}))
