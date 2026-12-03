import { ChevronRight } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, TOUCH } from '@/theme/tokens'

import { boardPeople, type BoardPerson } from './board-people'
import type { CompanyPayrollBoard, CompanyPayrollRate } from './company-payroll-sources'

type CompanyPersonListProps = {
  readonly board: CompanyPayrollBoard
  readonly rates: readonly CompanyPayrollRate[]
  readonly onOpen: (personId: string) => void
}

/** Những người trong bảng lương của kỳ, mỗi người một dòng ngăn bằng đường mảnh; chạm một người mở phiếu lương của người đó. */
export function CompanyPersonList({ board, rates, onOpen }: CompanyPersonListProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const people = boardPeople(board, rates, t, format)
  return (
    <Card style={styles.card}>
      <AppText variant="heading" accessibilityRole="header" style={styles.inset}>
        {t(`payroll.company.${board.group}.peopleTitle`, { count: format.integer(people.length) })}
      </AppText>
      {people.length === 0 ? (
        <AppText color={colors.text3} style={[styles.inset, styles.empty]}>
          {t(`payroll.company.${board.group}.peopleEmpty`)}
        </AppText>
      ) : null}
      <View>
        {people.map((person, index) => (
          <View key={person.id} style={index === 0 ? undefined : styles.divided}>
            <PersonRow person={person} onPress={() => onOpen(person.id)} />
          </View>
        ))}
      </View>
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
          <AppText variant="label" style={styles.tabular}>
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

const useStyles = createStyles(({ colors }) => ({
  // Dòng người chạm sát hai mép trong của thẻ để đường kẻ và nền khi nhấn chạy hết bề ngang
  card: { gap: space[1], paddingHorizontal: 0, paddingBottom: space[1] },
  inset: { paddingHorizontal: space[4] },
  empty: { paddingBottom: space[3] },
  divided: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  row: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingVertical: space[3],
    paddingHorizontal: space[4],
  },
  rowPressed: { backgroundColor: colors.surface },
  rowBody: { flex: 1, minWidth: 0, gap: space[1] },
  // Tên dài hay cỡ chữ lớn thì số tiền xuống hàng, không chữ nào bị cắt
  rowHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space[2] },
  name: { flexShrink: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  chip: { alignSelf: 'flex-start' },
}))
