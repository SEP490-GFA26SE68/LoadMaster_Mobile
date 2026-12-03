import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useFormat, useT } from '@/lib/i18n'
import type { SupportTicket, TicketReply } from '@/lib/mock-db'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { AttachmentStrip } from './AttachmentStrip'
import { TicketKindChip, TicketStatusChip } from './TicketChips'

/**
 * Nội dung yêu cầu, ghi chú của đội hỗ trợ và các lần trả lời theo thứ tự. Mỗi lời là một dòng ngăn bằng đường mảnh (không bong bóng nền
 * màu); lời của đội hỗ trợ nhận ra bằng tên vai trò luôn đi kèm tên người. Mã yêu cầu vẽ JetBrains Mono.
 */
export function TicketThread({ ticket }: { readonly ticket: SupportTicket }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const time = useDateTime()
  return (
    <>
      <Card>
        <View style={styles.chips}>
          <TicketStatusChip status={ticket.status} />
          <TicketKindChip kind={ticket.kind} />
        </View>
        <AppText color={colors.text2} font="mono" style={styles.code}>
          {ticket.code ?? ticket.id}
        </AppText>
        <AppText variant="heading" accessibilityRole="header">
          {ticket.title}
        </AppText>
        <AppText color={colors.text2}>{t('support.thread.sentBy', { name: ticket.senderName, time: time(ticket.createdAt) })}</AppText>
        {ticket.status === 'IN_PROGRESS' && ticket.assignedToName !== undefined ? (
          <AppText color={colors.text2}>{t('support.thread.assignedTo', { name: ticket.assignedToName })}</AppText>
        ) : null}
        <View style={styles.body}>
          <AppText variant="label">{t('support.thread.body')}</AppText>
          <AppText>{ticket.description}</AppText>
          <AttachmentStrip images={ticket.attachments} />
        </View>
        {ticket.resolutionNote === undefined ? null : (
          <View style={styles.entry}>
            <AppText variant="label">{t('support.thread.supportNote')}</AppText>
            <AppText>{ticket.resolutionNote}</AppText>
          </View>
        )}
      </Card>
      <Card>
        <AppText variant="heading" accessibilityRole="header">
          {t('support.thread.replies')}
        </AppText>
        {ticket.replies.length === 0 ? (
          <AppText color={colors.text2}>{t('support.thread.noReplies')}</AppText>
        ) : (
          ticket.replies.map((reply, index) => <Reply key={index} reply={reply} />)
        )}
      </Card>
    </>
  )
}

function Reply({ reply }: { readonly reply: TicketReply }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const time = useDateTime()
  return (
    <View style={styles.entry}>
      <AppText variant="label">{t('support.thread.author', { name: reply.authorName, role: t(`roles.${reply.authorRole}`) })}</AppText>
      <AppText color={colors.text2}>{time(reply.at)}</AppText>
      <AppText>{reply.text}</AppText>
      <AttachmentStrip images={reply.images} />
    </View>
  )
}

function useDateTime() {
  const format = useFormat()
  return (iso: string) => `${format.date(iso)} ${format.time(iso)}`
}

const useStyles = createStyles(({ colors }) => ({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  code: { fontVariant: ['tabular-nums'] },
  body: { gap: space[2], paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  entry: { gap: space[1], paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
}))
