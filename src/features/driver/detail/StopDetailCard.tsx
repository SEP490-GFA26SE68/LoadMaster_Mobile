import { useState } from 'react'
import { ChevronDown, ChevronUp, CircleCheck } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { StopDot } from '@/components/StopDot'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, TOUCH } from '@/theme/tokens'

import type { DriverTripDetailStop } from '../driver-model'
import { StopPackages } from './StopPackages'
import { StopRecipient, StopTimes } from './StopRecipient'

const STATUS_TONE = { COMPLETED: 'success', ARRIVED: 'azure', PENDING: 'neutral' } as const

/**
 * Một điểm giao trong danh sách của Chi tiết chuyến: dòng đóng sẵn (số điểm trên màu định danh, tên, địa chỉ; dấu xong khi đã giao), bấm để mở
 * trạng thái, người nhận, giờ và kiện ngay dưới — không khung màu, không thẻ lồng. `divided`: kẻ đường mảnh phía trên (mọi dòng trừ dòng đầu).
 */
export function StopDetailCard({ stop, divided = false }: { readonly stop: DriverTripDetailStop; readonly divided?: boolean }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [open, setOpen] = useState(false)
  const Chevron = open ? ChevronUp : ChevronDown

  const status = stop.status === 'COMPLETED' || stop.status === 'ARRIVED' ? stop.status : 'PENDING'
  const title = stop.name || stop.address
  const address = stop.address && stop.address !== title ? stop.address : undefined

  return (
    <View style={divided ? styles.divided : undefined}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((prev) => !prev)}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}>
        <StopDot number={stop.number} />
        <View style={styles.titleCol}>
          <AppText variant="label" numberOfLines={open ? undefined : 2}>
            {title}
          </AppText>
          {address === undefined ? null : (
            <AppText color={colors.text2} numberOfLines={open ? undefined : 2}>
              {address}
            </AppText>
          )}
        </View>
        {status === 'COMPLETED' ? <CircleCheck size={20} color={badgeTones.success.fg} strokeWidth={1.5} /> : null}
        <Chevron size={20} color={colors.text2} strokeWidth={1.5} />
      </Pressable>

      {open ? (
        <View style={styles.body}>
          <View style={styles.chips}>
            <Chip tone={STATUS_TONE[status]} label={t(`driver.detail.stopStatus.${status}`)} />
            {stop.plannedStatus && stop.plannedStatus !== 'OK' ? (
              <Chip tone={stop.plannedStatus === 'MISSED' ? 'danger' : 'warning'} label={t(`common.deadlineStatuses.${stop.plannedStatus}`)} />
            ) : null}
          </View>
          <StopRecipient stop={stop} />
          <StopTimes stop={stop} />
          {stop.packages.length > 0 ? <StopPackages packages={stop.packages} /> : null}
        </View>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  divided: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  header: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[4],
    paddingVertical: space[3],
  },
  pressed: { backgroundColor: colors.surface },
  titleCol: { flex: 1, minWidth: 0, gap: 2 },
  body: { gap: space[3], paddingHorizontal: space[4], paddingBottom: space[4] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
}))
