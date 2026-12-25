import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Card } from '@/components/Card'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { ApproveRouteSheet, type AskedRoute } from './ApproveRouteSheet'
import { approvalQuestion, isOutdatedRun, proposalRuns } from './route-proposals'
import { RouteProposalItem } from './RouteProposalItem'
import type { RouteProposal } from './stop-order-model'
import type { StopOrder } from './useStopOrder'
import { hasRouteProposals, isWritingStopOrder, useApproveRouteProposal, useHasLivePlan, useRouteProposals } from './useStopOrderQueries'

/**
 * Đề xuất của lần tối ưu tuyến gần nhất, cùng đề xuất đang dùng nếu nó thuộc lần cũ hơn. Chuyến chưa tối ưu tuyến lần nào thì không có thẻ:
 * tuyến là tuỳ chọn, thiếu nó không phải việc còn dở. Điểm giao đổi sau lần tối ưu thì đề xuất chỉ còn để xem, kèm lý do.
 */
export function RouteProposalsCard({ order }: { readonly order: StopOrder }) {
  const t = useT()
  const { colors } = useTheme()
  const client = useQueryClient()
  const { tripId, editable, savedIds, nameOf } = order
  const [asked, setAsked] = useState<AskedRoute | null>(null)
  const proposals = useRouteProposals(tripId, order.planning && hasRouteProposals())
  const runs = proposalRuns(proposals.data ?? [])
  const hasLivePlan = useHasLivePlan(tripId, editable && runs.length > 0) !== false
  const approve = useApproveRouteProposal(tripId)
  const [latest, ...older] = runs
  if (latest === undefined) return null

  const send = (proposal: RouteProposal) => {
    if (isWritingStopOrder(client, tripId)) return
    order.dismiss()
    approve.mutate(proposal.id, {
      onSuccess: () => {
        order.drop()
        order.optimize.clear()
      },
      onSettled: () => setAsked(null),
    })
  }
  const ask = (proposal: RouteProposal) => {
    const question = approvalQuestion(proposal, savedIds, hasLivePlan)
    if (question === null) send(proposal)
    else setAsked({ proposal, before: savedIds, reorders: question === 'order', stalesPlans: hasLivePlan })
  }
  const inUse = older.flatMap((run) => run.proposals).filter((proposal) => proposal.approved)
  const outdated = isOutdatedRun(latest.proposals, savedIds)
  const sent = [...latest.proposals, ...inUse].find((proposal) => proposal.id === approve.variables)
  // Lỗi mà đề xuất đọc lại đã duyệt: việc đã xong, không còn là lỗi
  const approvedLabel = approve.isSuccess || (approve.isError && sent?.approved) ? sent?.label : undefined
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('trips.routePlans.title')}
      </AppText>
      {approvedLabel === undefined ? null : (
        <Banner tone="success" onDismiss={approve.reset}>
          {t('trips.routePlans.approvedToast', { label: approvedLabel })}
        </Banner>
      )}
      {approve.error && approvedLabel === undefined ? <Banner tone="danger">{dataErrorMessage(approve.error, t)}</Banner> : null}
      {editable && outdated ? <AppText color={colors.text2}>{t('trips.routePlans.outdated')}</AppText> : null}
      {[...latest.proposals, ...inUse].map((proposal) => (
        <RouteProposalItem key={proposal.id} proposal={proposal} nameOf={nameOf} editable={editable} disabled={outdated || order.busy} onApprove={() => ask(proposal)} />
      ))}
      <ApproveRouteSheet
        asked={asked}
        nameOf={nameOf}
        pending={approve.isPending}
        onApprove={() => asked && send(asked.proposal)}
        onClose={() => setAsked(null)}
      />
    </Card>
  )
}
