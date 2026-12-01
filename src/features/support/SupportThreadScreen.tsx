import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { KeyboardAvoidingView, StyleSheet } from 'react-native'

import { Banner } from '@/components/Banner'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { ReplyForm } from './ReplyForm'
import { TicketThread } from './TicketThread'
import { useSupportTicket } from './useSupportQueries'

type SupportThreadScreenProps = {
  readonly ticketId: string
  /** Vừa gửi xong ở form: màn nói đã gửi kèm mã yêu cầu. */
  readonly justSent?: boolean
}

/** Trao đổi của một yêu cầu hỗ trợ: đọc, trả lời kèm ảnh. Tự đọc lại khi đang mở; yêu cầu đã đóng chỉ đọc. */
export function SupportThreadScreen({ ticketId, justSent = false }: SupportThreadScreenProps) {
  const t = useT()
  const router = useRouter()
  const query = useSupportTicket(ticketId)
  const ticket = query.data
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen
        title={t('support.thread.title')}
        leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={() => router.back()} />}
        scroll
        refresh={{ refreshing: query.isRefetching, onRefresh: () => void query.refetch() }}>
        {query.isPending ? (
          <LoadingState shape="detail" />
        ) : ticket === undefined ? (
          <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
        ) : (
          <>
            {justSent ? <Banner tone="success">{t('support.thread.sent', { id: ticket.code ?? ticket.id })}</Banner> : null}
            <TicketThread ticket={ticket} />
            {ticket.status === 'CLOSED' ? <Banner tone="info">{t('support.thread.closedHint')}</Banner> : <ReplyForm ticketId={ticketId} />}
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({ flex: { flex: 1 } })
