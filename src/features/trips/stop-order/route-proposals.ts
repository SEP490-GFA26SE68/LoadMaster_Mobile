import { sameOrder, sameStops } from '../stop-order-draft'
import type { RouteProposal } from './stop-order-model'

/** Một lần bấm "Tối ưu tuyến": các đề xuất A · B · C của lần đó. */
export type ProposalRun = {
  readonly id: string
  readonly proposals: readonly RouteProposal[]
}

/** Gom đề xuất theo lần tối ưu. Danh sách vào đã xếp mới nhất trước nên lần xuất hiện đầu là lần mới nhất. */
export function proposalRuns(proposals: readonly RouteProposal[]): ProposalRun[] {
  const runs = new Map<string, RouteProposal[]>()
  for (const proposal of proposals) runs.set(proposal.runId, [...(runs.get(proposal.runId) ?? []), proposal])
  return [...runs].map(([id, items]) => ({ id, proposals: [...items].sort((a, b) => a.label.localeCompare(b.label)) }))
}

/**
 * Chuyến đã thêm hoặc bớt điểm giao sau lần tối ưu này: đề xuất của nó không còn nói về chuyến hiện tại, máy chủ cũng từ chối.
 * Đề xuất cũ không mang danh sách điểm thì không kết luận gì, để máy chủ quyết.
 */
export function isOutdatedRun(proposals: readonly RouteProposal[], currentIds: readonly string[]): boolean {
  return proposals.some((proposal) => proposal.stopIds.length > 0 && !sameStops(proposal.stopIds, currentIds))
}

/**
 * Câu hỏi trước khi duyệt một đề xuất, hỏi đúng một lần: `order` là duyệt xong thứ tự điểm giao sẽ đổi, `plans` là thứ tự giữ
 * nguyên nhưng phương án xếp hàng còn dùng được sẽ lỗi thời. `null` là duyệt ngay, không có gì để mất.
 */
export type ApprovalQuestion = 'order' | 'plans'

export function approvalQuestion(proposal: RouteProposal, savedIds: readonly string[], hasLivePlan: boolean): ApprovalQuestion | null {
  if (proposal.stopIds.length > 0 && !sameOrder(proposal.stopIds, savedIds)) return 'order'
  return hasLivePlan ? 'plans' : null
}
