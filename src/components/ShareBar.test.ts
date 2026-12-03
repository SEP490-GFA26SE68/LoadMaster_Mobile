import { shareSlots } from './ShareBar'

describe('shareSlots', () => {
  it('đánh số theo thứ tự chỉ các phần dương', () => {
    expect(shareSlots([8_000_000, 0, 5_088_000, undefined, 120_000])).toEqual([0, undefined, 1, undefined, 2])
  })

  it('phần âm không có chỗ trên thanh', () => {
    expect(shareSlots([-500, 1000])).toEqual([undefined, 0])
  })
})
