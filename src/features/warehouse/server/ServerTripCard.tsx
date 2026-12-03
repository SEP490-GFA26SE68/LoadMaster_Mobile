import { useRouter } from 'expo-router'
import { Box } from 'lucide-react-native'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { TripStatusChip } from '@/components/TripStatus'
import { LabelButton } from '@/features/packages/labels/LabelButton'
import { FigureRow } from '@/features/trips/FigureRow'
import { VehicleLine } from '@/features/trips/VehicleLine'
import { dataErrorMessage, useFormat, useT } from '@/lib/i18n'
import { space } from '@/theme/tokens'

import { loadingPath, planPath } from '../session-routes'
import { Warning } from '../trips/WarehouseTripCard'
import type { ServerWarehouseTrip } from '../warehouse-server-model'
import { useStartServerLoading } from './useServerWarehouseQueries'

/**
 * Một chuyến ở tab Kho khi nguồn là máy chủ (như `ServerWarehouseTripCard` của web), cỡ điện thoại: mã chuyến (mono) cùng chip trạng
 * thái, xe một dòng có icon nhỏ, số kiện và giờ xuất phát trên một hàng kẻ mảnh, và một nút 56 rộng hết thẻ theo nhóm — "Bắt đầu soạn hàng" (máy chủ mở phiên kèm bước soạn rồi màn
 * mở phiên đó), "Tiếp tục soạn / xếp" (mở lại phiên của máy chủ, ở máy nào cũng được), "Xem chuyến đã xếp". Chuyến chờ điều phối tối ưu lại
 * chỉ có một khung lý do, không nút. Mọi chuyến khác có thêm hai nút phụ: "Xem 3D" mở phương án đã duyệt ở dạng 3D, chỉ đọc, và "In nhãn
 * của chuyến" (chỉ khi kho kiện đọc máy chủ). Máy chủ không trả tên tuyến, tiến độ của danh sách: thẻ không vẽ các phần đó.
 */
export function ServerTripCard({ row, primary }: { row: ServerWarehouseTrip; primary: boolean }) {
  const t = useT()
  const format = useFormat()
  const unknown = t('serverWarehouse.unknown')
  return (
    <Card>
      <View style={styles.head}>
        <AppText variant="label" font="mono" accessibilityRole="header" style={styles.code}>
          {row.code}
        </AppText>
        <TripStatusChip status={row.status} />
      </View>
      {/* Tên xe có biển số: dòng riêng, biển số mono */}
      <VehicleLine name={row.vehicle === '' ? unknown : row.vehicle} muted={row.vehicle === ''} />
      <FigureRow
        figures={[
          {
            key: 'packages',
            label: t('serverWarehouse.packages'),
            value: row.packageCount === null ? unknown : format.integer(row.packageCount),
            plain: row.packageCount === null,
          },
          {
            key: 'departure',
            label: t('serverWarehouse.departure'),
            value: row.departureAt === null ? unknown : `${format.time(row.departureAt)} · ${format.date(row.departureAt)}`,
            plain: true,
            grow: 2,
          },
        ]}
      />
      {row.stage === 'stale' ? (
        <Warning tone="warning">{t(`serverWarehouse.replan.${row.replanReason ?? 'unknown'}`)}</Warning>
      ) : row.stage === 'waiting' ? (
        <StartButton row={row} primary={primary} />
      ) : (
        <OpenButton row={row} primary={primary} label={t(row.stage === 'loading' ? 'serverWarehouse.resume' : 'serverWarehouse.openLoaded')} />
      )}
      {row.stage === 'stale' ? null : (
        <>
          <PlanButton row={row} />
          <LabelButton
            source={{ tripId: row.id }}
            fileStem={row.code}
            accessibilityLabel={t('companyPackages.labels.tripLabel', { trip: row.code })}>
            {t('companyPackages.labels.trip')}
          </LabelButton>
        </>
      )}
    </Card>
  )
}

function OpenButton({ row, primary, label }: { row: ServerWarehouseTrip; primary: boolean; label: string }) {
  const t = useT()
  const router = useRouter()
  return (
    <Button
      variant={primary ? 'primary' : 'secondary'}
      accessibilityLabel={t('warehouseTrips.openLabel', { action: label, tripId: row.code })}
      onPress={() => router.push(loadingPath(row.id))}>
      {label}
    </Button>
  )
}

/** Xem phương án đã duyệt của chuyến ở dạng 3D (chỉ đọc): không mở phiên, không ghi gì lên máy chủ. */
function PlanButton({ row }: { row: ServerWarehouseTrip }) {
  const t = useT()
  const router = useRouter()
  const label = t('warehouse3d.plan.open')
  return (
    <Button
      variant="secondary"
      icon={Box}
      accessibilityLabel={t('warehouseTrips.openLabel', { action: label, tripId: row.code })}
      onPress={() => router.push(planPath(row.id))}>
      {label}
    </Button>
  )
}

/**
 * Bắt đầu soạn hàng: máy chủ chuyển chuyến sang Đang xếp hàng và trả phiên — màn mở phiên đó (đã có trong cache, không đọc lại). Máy chủ
 * từ chối thì câu lỗi nằm ngay trên nút (web nói bằng toast), bấm lại là thử lại.
 */
function StartButton({ row, primary }: { row: ServerWarehouseTrip; primary: boolean }) {
  const t = useT()
  const router = useRouter()
  const start = useStartServerLoading(row.id)
  const [failure, setFailure] = useState<string | null>(null)
  const label = t('serverWarehouse.start')

  async function handleStart() {
    setFailure(null)
    try {
      await start.mutateAsync()
      router.push(loadingPath(row.id))
    } catch (error) {
      setFailure(t('warehouseServer.startFailed', { reason: dataErrorMessage(error, t) }))
    }
  }

  return (
    <>
      {failure === null ? null : <Banner tone="danger">{failure}</Banner>}
      <Button write
        variant={primary ? 'primary' : 'secondary'}
        loading={start.isPending}
        accessibilityLabel={t('warehouseTrips.openLabel', { action: label, tripId: row.code })}
        onPress={() => void handleStart()}>
        {label}
      </Button>
    </>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space[3], rowGap: space[2] },
  code: { fontVariant: ['tabular-nums'] },
})
