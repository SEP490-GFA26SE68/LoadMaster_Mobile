import { ChevronRight, Users } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { badgeTones, colors, radius, space, TOUCH } from '@/theme/tokens'

import type { WarehousePayrollWorkerRow } from './company-warehouse-payroll-model'

type CompanyWorkerListProps = {
  readonly workers: readonly WarehousePayrollWorkerRow[]
  readonly onOpen: (workerId: string) => void
}

/** Các nhân viên kho trong bảng lương của kỳ; chạm một người mở phiếu lương của người đó. */
export function CompanyWorkerList({ workers, onOpen }: CompanyWorkerListProps) {
  const t = useT()
  const format = useFormat()
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerBadge}>
          <Users color={badgeTones.azure.fg} size={18} strokeWidth={1.5} />
        </View>
        <AppText variant="heading" accessibilityRole="header" style={styles.headerText}>
          {t('payroll.company.workers.title', { count: format.integer(workers.length) })}
        </AppText>
      </View>
      {workers.length === 0 ? <AppText color={colors.text3}>{t('payroll.company.workers.empty')}</AppText> : null}
      {workers.map((worker) => (
        <WorkerRow key={worker.workerId} worker={worker} onPress={() => onOpen(worker.workerId)} />
      ))}
    </Card>
  )
}

function WorkerRow({ worker, onPress }: { readonly worker: WarehousePayrollWorkerRow; readonly onPress: () => void }) {
  const t = useT()
  const format = useFormat()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('payroll.company.workers.openHint')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.rowBody}>
        <View style={styles.rowHead}>
          <AppText variant="label" style={styles.name}>
            {worker.workerName}
          </AppText>
          <AppText variant="label" color={colors.primary} style={styles.tabular}>
            {format.currency(worker.totalSalaryVnd)}
          </AppText>
        </View>
        <AppText color={colors.text2}>
          {t('payroll.company.workers.figures', { packages: format.integer(worker.loadedPackages), kg: format.weight(worker.loadedKg) })}
        </AppText>
        {worker.kpiAchieved === null ? null : (
          <View style={styles.chip}>
            <Chip
              tone={worker.kpiAchieved ? 'success' : 'neutral'}
              label={t(worker.kpiAchieved ? 'payroll.breakdown.kpiAchieved' : 'payroll.breakdown.kpiNotAchieved')}
            />
          </View>
        )}
      </View>
      <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: { gap: space[3] },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  headerBadge: { width: 32, height: 32, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: badgeTones.azure.bg },
  headerText: { flexShrink: 1 },
  row: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    padding: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    backgroundColor: colors.bg,
  },
  rowPressed: { backgroundColor: colors.surface },
  rowBody: { flex: 1, minWidth: 0, gap: space[1] },
  // Tên dài hay cỡ chữ lớn thì số tiền xuống hàng, không chữ nào bị cắt
  rowHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space[2] },
  name: { flexShrink: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  chip: { alignSelf: 'flex-start' },
})
