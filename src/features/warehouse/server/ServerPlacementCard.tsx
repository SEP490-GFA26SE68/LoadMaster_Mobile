import { memo, type ReactNode } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { ListWindowStatus, useListWindow, type ListWindowState } from '@/components/ListPager'
import { StopDot } from '@/components/StopDot'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, type BadgeTone } from '@/theme/tokens'

import type { ServerLoadingRow, ServerPlacementState } from '../server-loading'
import type { ServerPlacement } from '../warehouse-server-model'
import { serverStopText } from './ServerPackageSummary'

/**
 * Thẻ kiện cần xếp của phiên máy chủ (như `ServerPlacementCard` của web), một cột ở 360 dp: tên, mã vạch, mã kho kiện, điểm giao, kích thước
 * khi đặt (cm), khối lượng (kg, khi máy chủ trả) và vị trí đặt bằng số kèm cách đo. Việc phụ của bước (ghi sai lệch vị trí, lý do bị từ
 * chối xác nhận tay) truyền làm `children`. App không có khung 3D: hình chỗ đặt là sơ đồ 2D `ServerHoldSketch` ngay dưới thẻ.
 */
export function ServerPlacementCard({ placement, step, total, children }: { placement: ServerPlacement; step: number; total: number; children: ReactNode }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const cm = (value: number) => format.lengthValue(value)
  const unknown = t('serverWarehouse.unknown')
  const stop = serverStopText(placement, t)
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('serverWarehouse.session.current', { step, total })}
      </AppText>
      <Fact label={t('serverWarehouse.session.name')}>{placement.name}</Fact>
      <View style={styles.pair}>
        <Fact label={t('serverWarehouse.session.barcode')} code mono={placement.barcode !== null}>
          {placement.barcode ?? unknown}
        </Fact>
        <Fact label={t('serverWarehouse.session.packageId')} code mono={placement.packageId !== null}>
          {placement.packageId ?? unknown}
        </Fact>
      </View>
      {stop === '' ? null : (
        <View accessible accessibilityLabel={`${t('serverWarehouse.session.stop')}: ${stop}`} style={styles.fact}>
          <AppText color={colors.text3}>{t('serverWarehouse.session.stop')}</AppText>
          <View style={styles.stop}>
            {placement.stopSequence === null ? null : <StopDot number={placement.stopSequence} />}
            <AppText variant="label" style={styles.flex}>
              {stop}
            </AppText>
          </View>
        </View>
      )}
      <View style={styles.pair}>
        <Fact label={t('serverWarehouse.session.size')} code>
          {t('serverWarehouse.session.sizeValue', { length: cm(placement.lengthCm), width: cm(placement.widthCm), height: cm(placement.heightCm) })}
        </Fact>
        {placement.weightKg === null ? null : (
          <Fact label={t('serverWarehouse.session.weight')} code>
            {format.weight(placement.weightKg)}
          </Fact>
        )}
      </View>
      <View style={styles.fact}>
        <AppText color={colors.text3}>{t('serverWarehouse.session.position')}</AppText>
        <AppText variant="heading" style={styles.code}>
          {t('serverWarehouse.session.positionValue', { x: cm(placement.x), y: cm(placement.y), z: cm(placement.z) })}
        </AppText>
        <AppText color={colors.text2}>{t('serverWarehouse.session.positionHint')}</AppText>
      </View>
      {children}
    </Card>
  )
}

export const OUTCOME_TONE = { confirmed: 'success', deviation: 'warning', damaged: 'danger', current: 'azure', pending: 'neutral' } as const satisfies Record<
  ServerPlacementState,
  BadgeTone
>

const FOLLOW_PLACEMENT = {
  keyOf: (row: ServerLoadingRow) => row.placement.id,
  stateOf: (row: ServerLoadingRow) => row.state,
}

/** Cửa sổ thứ tự xếp: lúc mở 10 kiện, lướt xuống thêm 10. Gọi từ màn xếp để móc `onEndReached` của `Screen`. */
export function useServerPlacementWindow(rows: readonly ServerLoadingRow[]): ListWindowState<ServerLoadingRow> {
  return useListWindow(rows, FOLLOW_PLACEMENT)
}

/** Thứ tự xếp của phiên kèm trạng thái từng kiện bằng chữ (không chỉ màu); kiện đang xếp in đậm. Lúc mở 10 kiện. */
export function ServerPlacementList({ window }: { window: ListWindowState<ServerLoadingRow> }) {
  const t = useT()
  if (window.total === 0) return null
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('serverWarehouse.session.list')}
      </AppText>
      <View accessibilityRole="list">
        {window.items.map(({ placement, state, manualPending }, index) => (
          <PlacementRow
            key={placement.id}
            name={placement.name}
            step={index + 1}
            state={state}
            manualPending={manualPending}
            last={index === window.items.length - 1}
          />
        ))}
      </View>
      <ListWindowStatus window={window} />
    </Card>
  )
}

type PlacementRowProps = { name: string; step: number; state: ServerPlacementState; manualPending: boolean; last: boolean }

/** Một dòng của thứ tự xếp. `memo` theo giá trị: mỗi lần đối chiếu một kiện chỉ dòng của kiện đó (và kiện kế tiếp) vẽ lại. */
const PlacementRow = memo(function PlacementRow({ name, step, state, manualPending, last }: PlacementRowProps) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  return (
    <View style={[styles.row, last && styles.lastRow]}>
      <AppText color={colors.text3} style={[styles.code, styles.step]}>
        {t('serverWarehouse.session.stepLabel', { step })}
      </AppText>
      <View style={styles.flex}>
        <AppText variant={state === 'current' ? 'label' : 'body'} numberOfLines={2}>
          {name}
        </AppText>
        {manualPending ? (
          <AppText variant="label" color={badgeTones.warning.fg}>
            {t('serverWarehouse.session.manualPending')}
          </AppText>
        ) : null}
      </View>
      <Chip tone={OUTCOME_TONE[state]} label={t(`serverWarehouse.session.outcomes.${state}`)} />
    </View>
  )
})

/** Một thông tin của kiện: nhãn trên, giá trị dưới. `code`: chữ số đều cột; `mono`: mã in trên nhãn (JetBrains Mono). */
function Fact({ label, code = false, mono = false, children }: { label: string; code?: boolean; mono?: boolean; children: ReactNode }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={styles.fact}>
      <AppText color={colors.text3}>{label}</AppText>
      <AppText variant="label" font={mono ? 'mono' : undefined} style={code ? styles.code : undefined}>
        {children}
      </AppText>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  pair: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space[4], rowGap: space[3] },
  fact: { flexGrow: 1, flexBasis: '40%', minWidth: 0, gap: 2 },
  stop: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  code: { fontVariant: ['tabular-nums'] },
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 56, paddingVertical: space[2], borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  lastRow: { borderBottomWidth: 0 },
  step: { width: 64 },
}))
