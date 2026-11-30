import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useAuth } from '@/features/auth/AuthProvider'
import type { SupportTicket } from '@/lib/mock-db'
import { pollInterval } from '@/lib/polling'

import { createSupportTicket, fetchSupportTicket, listMySupportTickets, replyToSupportTicket } from './support-api'

/** Khoá truy vấn nằm dưới tên feature `support`: `networkMode` theo nguồn dữ liệu của feature. */
export const supportKeys = {
  all: ['support'] as const,
  mine: ['support', 'mine'] as const,
  ticket: (ticketId: string) => ['support', 'ticket', ticketId] as const,
}

/** Trả lời của đội hỗ trợ tự hiện trong lúc người dùng đang mở trao đổi. */
const THREAD_POLL_MS = 30_000

export function useMySupportTickets() {
  return useQuery({ queryKey: supportKeys.mine, queryFn: listMySupportTickets, staleTime: 0 })
}

/** Một yêu cầu kèm trao đổi. Yêu cầu đã đóng không có trả lời mới nên thôi đọc lại. */
export function useSupportTicket(ticketId: string) {
  return useQuery({
    queryKey: supportKeys.ticket(ticketId),
    queryFn: () => fetchSupportTicket(ticketId),
    staleTime: 0,
    refetchInterval: (query) => pollInterval(query, query.state.data?.status === 'CLOSED' ? null : THREAD_POLL_MS),
  })
}

/** Ghi xong thì trao đổi có ngay bản vừa ghi, danh sách đọc lại. */
function useKeepTicket() {
  const queryClient = useQueryClient()
  return (ticket: SupportTicket) => {
    queryClient.setQueryData(supportKeys.ticket(ticket.id), ticket)
    void queryClient.invalidateQueries({ queryKey: supportKeys.mine })
  }
}

export function useCreateSupportTicket() {
  const keep = useKeepTicket()
  return useMutation({ mutationFn: createSupportTicket, onSuccess: keep })
}

export function useReplyToSupportTicket(ticketId: string) {
  const keep = useKeepTicket()
  const { user } = useAuth()
  return useMutation({
    mutationFn: ({ text, images }: { readonly text: string; readonly images: readonly string[] }) => {
      if (user === null) throw new Error('Trả lời yêu cầu hỗ trợ cần người đăng nhập')
      return replyToSupportTicket({ ticketId, text, images, author: { id: user.id, name: user.fullName, role: user.role } })
    },
    onSuccess: keep,
  })
}
