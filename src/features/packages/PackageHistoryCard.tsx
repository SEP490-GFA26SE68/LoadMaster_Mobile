import type { UseQueryResult } from '@tanstack/react-query'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { LoadingState } from '@/components/StateView'
import { dataErrorMessage, useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { historyActor, historyDetailText, historyText } from './package-history-text'
import type { PackageHistoryLine } from './packages-model'

/** Lịch sử của kiện, mới nhất trước. Đọc lỗi thì nói tại thẻ này kèm nút thử lại, thông tin kiện không mất. */
export function PackageHistoryCard({ history }: { history: UseQueryResult<readonly PackageHistoryLine[]> }) {
  const { colors } = useTheme()
  const t = useT()
  const { data } = history

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('companyPackages.history.title')}
      </AppText>
      {history.isError ? (
        <>
          <Banner tone="danger">{dataErrorMessage(history.error, t)}</Banner>
          <Button variant="secondary" loading={history.isRefetching} onPress={() => void history.refetch()}>
            {t('common.retry')}
          </Button>
        </>
      ) : null}
      {data === undefined ? (
        history.isError ? null : <LoadingState label={t('companyPackages.history.loading')} />
      ) : data.length === 0 ? (
        <AppText color={colors.text2}>{t('companyPackages.history.empty')}</AppText>
      ) : (
        <View>
          {data.map((line) => (
            <HistoryRow key={line.id} line={line} />
          ))}
        </View>
      )}
    </Card>
  )
}

function HistoryRow({ line }: { line: PackageHistoryLine }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const actor = historyActor(line, t)
  const when = `${format.time(line.at)} ${format.date(line.at)}${actor === null ? '' : ` · ${actor}`}`
  const text = historyText(line, t)
  const details = line.kind === 'action' ? line.details.map((detail) => historyDetailText(detail, t)) : []

  return (
    <View style={styles.row} accessible accessibilityLabel={[text, ...details, when].join('. ')}>
      <AppText>{text}</AppText>
      {details.map((detail) => (
        <AppText key={detail} color={colors.text2}>
          {detail}
        </AppText>
      ))}
      <AppText color={colors.text3} style={styles.when}>
        {when}
      </AppText>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: { gap: space[1], paddingVertical: space[2], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  when: { fontVariant: ['tabular-nums'] },
}))
