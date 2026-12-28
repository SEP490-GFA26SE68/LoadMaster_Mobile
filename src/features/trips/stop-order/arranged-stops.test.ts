import { arrangedStops } from './arranged-stops'

const STOPS = [
  { id: 'a', number: 1, name: 'Thủ Đức' },
  { id: 'b', number: 2, name: 'Dĩ An' },
  { id: 'c', number: 3, name: 'Biên Hoà' },
]

describe('các điểm giao theo thứ tự đang sắp', () => {
  it('chưa sắp gì thì giữ đúng số đang lưu, không điểm nào nói mình vừa bị dời', () => {
    expect(arrangedStops(STOPS, ['a', 'b', 'c'])).toEqual(STOPS)
  })

  it('đánh số lại theo chỗ mới và nhớ số cũ của từng điểm bị dời', () => {
    expect(arrangedStops(STOPS, ['c', 'a', 'b'])).toEqual([
      { id: 'c', number: 1, was: 3, name: 'Biên Hoà' },
      { id: 'a', number: 2, was: 1, name: 'Thủ Đức' },
      { id: 'b', number: 3, was: 2, name: 'Dĩ An' },
    ])
  })

  it('điểm không đổi chỗ thì không mang số cũ', () => {
    expect(arrangedStops(STOPS, ['b', 'a', 'c'])[2]).toEqual(STOPS[2])
  })

  it('mã của điểm chuyến vừa bớt thì bỏ qua', () => {
    expect(arrangedStops(STOPS, ['c', 'x', 'a', 'b']).map((stop) => stop.id)).toEqual(['c', 'a', 'b'])
  })
})
