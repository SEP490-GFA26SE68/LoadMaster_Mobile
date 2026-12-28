import { approvalQuestion, isOutdatedRun, proposalRuns } from './route-proposals'
import type { RouteProposal } from './stop-order-model'

const proposal = (patch: Partial<RouteProposal>): RouteProposal => ({ id: '1', runId: 'run-1', label: 'A', objective: 'SHORTEST', stopIds: ['31', '12', '27'], approved: false, ...patch })

describe('proposalRuns', () => {
  it('gom đề xuất theo lần tối ưu, lần mới nhất trước, trong một lần xếp A rồi B rồi C', () => {
    const runs = proposalRuns([
      proposal({ id: '6', runId: 'moi', label: 'C' }),
      proposal({ id: '4', runId: 'moi', label: 'A' }),
      proposal({ id: '3', runId: 'cu', label: 'B' }),
      proposal({ id: '5', runId: 'moi', label: 'B' }),
      proposal({ id: '2', runId: 'cu', label: 'A' }),
    ])
    expect(runs.map((run) => [run.id, run.proposals.map((item) => item.id)])).toEqual([
      ['moi', ['4', '5', '6']],
      ['cu', ['2', '3']],
    ])
  })

  it('chưa có đề xuất nào thì không có lần nào', () => {
    expect(proposalRuns([])).toEqual([])
  })
})

describe('isOutdatedRun', () => {
  it('đề xuất tính cho đúng tập điểm hiện tại thì còn dùng được, dù thứ tự khác', () => {
    expect(isOutdatedRun([proposal({ stopIds: ['27', '31', '12'] })], ['31', '12', '27'])).toBe(false)
  })

  it('chuyến thêm hay bớt điểm sau khi tối ưu thì cả lần đó không duyệt được nữa', () => {
    expect(isOutdatedRun([proposal({ stopIds: ['31', '12'] })], ['31', '12', '27'])).toBe(true)
    expect(isOutdatedRun([proposal({ stopIds: ['31', '12', '27', '40'] })], ['31', '12', '27'])).toBe(true)
  })

  it('bản cũ không mang danh sách điểm thì không kết luận gì', () => {
    expect(isOutdatedRun([proposal({ stopIds: [] })], ['31', '12', '27'])).toBe(false)
  })
})

describe('approvalQuestion', () => {
  const saved = ['31', '12', '27']

  it('đề xuất đổi thứ tự điểm giao thì hỏi, kể cả khi chưa có phương án xếp hàng nào', () => {
    expect(approvalQuestion(proposal({ stopIds: ['27', '31', '12'] }), saved, false)).toBe('order')
    expect(approvalQuestion(proposal({ stopIds: ['27', '31', '12'] }), saved, true)).toBe('order')
  })

  it('giữ thứ tự nhưng làm lỗi thời phương án xếp hàng còn dùng được thì vẫn hỏi', () => {
    expect(approvalQuestion(proposal({}), saved, true)).toBe('plans')
  })

  it('giữ thứ tự và không có phương án nào để mất thì duyệt ngay', () => {
    expect(approvalQuestion(proposal({}), saved, false)).toBeNull()
  })

  it('bản cũ không mang danh sách điểm: không nói được thứ tự mới, chỉ hỏi khi có phương án để mất', () => {
    expect(approvalQuestion(proposal({ stopIds: [] }), saved, false)).toBeNull()
    expect(approvalQuestion(proposal({ stopIds: [] }), saved, true)).toBe('plans')
  })
})
