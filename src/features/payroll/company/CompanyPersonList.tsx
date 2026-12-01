import { ChevronRight, Users } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

import { boardPeople, type BoardPerson } from './board-people'
import type { CompanyPayrollBoard, CompanyPayrollRate } from './company-payroll-sources'

type CompanyPersonListProps = {
  readonly board: CompanyPayrollBoard
  readonly rates: readonly CompanyPayrollRate[]
  readonly onOpen: (personId: string) => void
}

/** Những người trong bảng lương của kỳ; chạm một người mở phiếu lương của người đó. */
export function CompanyPersonList({ board, rates, onOpen }: CompanyPersonListProps) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const people = boardPeople(board, rates, t, format)
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerBadge}>
          <Users color={badgeTones.azure.fg} size={18} strokeWidth={1.5} />
        </View>
        <AppText variant="heading" accessibilityRole="header" style={styles.headerText}>
          {t(`payroll.company.${board.group}.peopleTitle`, { count: format.integer(people.length) })}
        </AppText>
      </View>
      {people.length === 0 ? <AppText color={colors.text3}>{t(`payroll.company.${board.group}.peopleEmpty`)}</AppText> : null}
      {people.map((person) => (
        <PersonRow key={person.id} person={person} onPress={() => onOpen(person.id)} />
      ))}
    </Card>
  )
}

function PersonRow({ person, onPress }: { readonly person: BoardPerson; readonly onPress: () => void }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('payroll.company.openHint')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.rowBody}>
        <View style={styles.rowHead}>
          <AppText variant="label" style={styles.name}>
            {person.name}
          </AppText>
          <AppText variant="label" color={colors.primary} style={styles.tabular}>
            {format.currency(person.totalVnd)}
          </AppText>
        </View>
        {person.lines.map((line) => (
          <AppText key={line} color={colors.text2}>
            {line}
          </AppText>
        ))}
        {person.kpiAchieved === null ? null : (
          <View style={styles.chip}>
            <Chip
              tone={person.kpiAchieved ? 'success' : 'neutral'}
              label={t(person.kpiAchieved ? 'payroll.breakdown.kpiAchieved' : 'payroll.breakdown.kpiNotAchieved')}
            />
          </View>
        )}
      </View>
      <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
    </Pressable>
  )
}

const useStyles = createStyles(({ colors, badgeTones }) => ({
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
}))
