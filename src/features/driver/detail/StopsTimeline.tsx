import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripDetailStop } from '../driver-model'
import { StopDetailCard } from './StopDetailCard'

/** Các điểm giao của chuyến: một thẻ, mỗi điểm một dòng ngăn bằng đường mảnh — không thẻ riêng cho từng điểm. */
export function StopsTimelineSection({ stops }: { readonly stops: readonly DriverTripDetailStop[] }) {
  const t = useT()
  const styles = useStyles()

  return (
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">
        {t('driver.detail.stopsTimeline')}
      </AppText>
      {stops.length > 0 ? (
        <Card style={styles.list}>
          {stops.map((stop, index) => (
            <StopDetailCard key={stop.id} stop={stop} divided={index > 0} />
          ))}
        </Card>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(() => ({
  section: { gap: space[3], marginTop: space[2] },
  // Thẻ chỉ là khung của danh sách: dòng tự lo lề trong
  list: { padding: 0, gap: 0, overflow: 'hidden' },
}))
