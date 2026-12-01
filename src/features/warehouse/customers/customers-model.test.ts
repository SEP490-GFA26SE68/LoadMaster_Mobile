import { groupByCustomer, receivedPercent, receivingState, type ReceivingRequirement } from './customers-model'

const requirement = (id: string, received: number, expected: number | null): ReceivingRequirement => ({
  id,
  destination: 'Kho Amata',
  status: 'PENDING',
  received,
  expected,
})

test('gom yêu cầu theo khách, giữ thứ tự đầu vào; yêu cầu không có khách đứng riêng', () => {
  const groups = groupByCustomer([
    { customerId: '5', customerName: 'Điện máy Xanh', requirement: requirement('31', 0, 4) },
    { customerId: null, customerName: null, requirement: requirement('32', 1, null) },
    { customerId: '8', customerName: 'Phú Thái', requirement: requirement('33', 2, 2) },
    { customerId: '5', customerName: 'Điện máy Xanh', requirement: requirement('34', 5, 4) },
    { customerId: null, customerName: null, requirement: requirement('35', 0, null) },
  ])
  expect(groups.map(({ name, requirements }) => [name, requirements.map((item) => item.id)])).toEqual([
    ['Điện máy Xanh', ['31', '34']],
    [null, ['32']],
    ['Phú Thái', ['33']],
    [null, ['35']],
  ])
  expect(new Set(groups.map((group) => group.id)).size).toBe(4)
})

test.each([
  [1, 4, { kind: 'remaining', count: 3 }],
  [4, 4, { kind: 'complete', count: 0 }],
  [6, 4, { kind: 'exceeded', count: 2 }],
  [2, null, { kind: 'noExpected', count: 0 }],
] as const)('đã nhận %s trên %s kiện dự kiến', (received, expected, state) => {
  expect(receivingState(requirement('31', received, expected))).toEqual(state)
})

test('phần trăm đã nhận không vượt 100; không có số dự kiến thì không có phần trăm', () => {
  expect(receivedPercent(requirement('31', 1, 4))).toBe(25)
  expect(receivedPercent(requirement('31', 6, 4))).toBe(100)
  expect(receivedPercent(requirement('31', 6, 0))).toBeNull()
  expect(receivedPercent(requirement('31', 6, null))).toBeNull()
})
