import { useRouter } from 'expo-router'
import { ArrowLeft, ChevronRight, MessageSquarePlus } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useFormat, useT } from '@/lib/i18n'
import type { SupportTicket } from '@/lib/mock-db'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space, TOUCH } from '@/theme/tokens'

import { TicketKindChip, TicketStatusChip } from './TicketChips'
import { useMySupportTickets } from './useSupportQueries'

/** Yêu cầu hỗ trợ do chính người dùng gửi (mở từ Tài khoản và từ chuông). Nút chính: gửi yêu cầu mới. */
export function SupportListScreen() {
  const { colors } = useTheme()
  const t = useT()
  const router = useRouter()
  const query = useMySupportTickets()
  return (
    <Screen
      title={t('support.mine.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={() => router.back()} />}
      scroll
      refresh={{ refreshing: query.isRefetching, onRefresh: () => void query.refetch() }}
      footer={
        <Button icon={MessageSquarePlus} onPress={() => router.push('/support/new')}>
          {t('support.mine.new')}
        </Button>
      }>
      <AppText color={colors.text2}>{t('support.mine.description')}</AppText>
      {query.isPending ? (
        <LoadingState shape="list" />
      ) : query.data === undefined ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? (
        <EmptyState title={t('support.mine.emptyTitle')} description={t('support.mine.empty')} />
      ) : (
        query.data.map((ticket) => (
          <TicketRow key={ticket.id} ticket={ticket} onOpen={() => router.push({ pathname: '/support/[ticketId]', params: { ticketId: ticket.id } })} />
        ))
      )}
    </Screen>
  )
}

/** Cả thẻ là một nút: tên đọc gom tiêu đề, trạng thái, loại, mã, lần cập nhật — trình đọc màn hình không đọc chữ bên trong nút. */
function TicketRow({ ticket, onOpen }: { readonly ticket: SupportTicket; readonly onOpen: () => void }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const code = ticket.code ?? ticket.id
  const updated = t('support.mine.updated', { time: `${format.date(ticket.updatedAt)} ${format.time(ticket.updatedAt)}` })
  const name = [t('support.mine.open', { title: ticket.title }), t(`support.statuses.${ticket.status}`), t(`support.kinds.${ticket.kind}`), code, updated]
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={name.join(', ')} onPress={onOpen} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.main}>
        <View style={styles.chips}>
          <TicketStatusChip status={ticket.status} />
          <TicketKindChip kind={ticket.kind} />
        </View>
        <AppText variant="heading" color={ticket.status === 'CLOSED' ? colors.text2 : colors.text}>
          {ticket.title}
        </AppText>
        <AppText color={colors.text2}>{code}</AppText>
        <AppText color={colors.text2}>{updated}</AppText>
      </View>
      <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
    </Pressable>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: {
    minHeight: TOUCH,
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
  pressed: { backgroundColor: colors.surface },
  main: { flex: 1, minWidth: 0, gap: space[1] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
}))
