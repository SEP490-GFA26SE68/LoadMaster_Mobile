import type { RequirementStatus } from '@/lib/mock-db'

/** Một yêu cầu giao của khách, phần màn kho đọc: đã nhận bao nhiêu kiện trên số dự kiến. */
export type ReceivingRequirement = {
  readonly id: string
  readonly destination: string
  readonly status: RequirementStatus
  readonly received: number
  /** `null`: yêu cầu không ghi số kiện dự kiến. */
  readonly expected: number | null
}

/** Một khách gửi hàng kèm các yêu cầu giao của khách. */
export type ShippingCustomer = {
  readonly id: string
  /** `null`: yêu cầu không ghi khách hàng. */
  readonly name: string | null
  readonly requirements: readonly ReceivingRequirement[]
}

/** Việc màn Khách gửi hàng làm được với nguồn đang dùng. */
export type ShippingCustomersCapabilities = {
  /** Nguồn có khách hàng của yêu cầu giao. Không có thì app không có nút và route của màn. */
  readonly customers: boolean
}

type CustomerRow = {
  readonly customerId: string | null
  readonly customerName: string | null
  readonly requirement: ReceivingRequirement
}

/** Gom theo khách, giữ thứ tự đầu vào. Yêu cầu không ghi khách đứng riêng từng dòng: không biết chúng có cùng một khách không. */
export function groupByCustomer(rows: readonly CustomerRow[]): ShippingCustomer[] {
  const groups = new Map<string, { id: string; name: string | null; requirements: ReceivingRequirement[] }>()
  for (const { customerId, customerName, requirement } of rows) {
    const id = customerId ?? `unknown-${requirement.id}`
    const group = groups.get(id)
    if (group === undefined) groups.set(id, { id, name: customerName, requirements: [requirement] })
    else group.requirements.push(requirement)
  }
  return [...groups.values()]
}

export type ReceivingState = { readonly kind: 'remaining' | 'complete' | 'exceeded' | 'noExpected'; readonly count: number }

/** Còn thiếu, đủ hay vượt số kiện dự kiến. */
export function receivingState({ received, expected }: ReceivingRequirement): ReceivingState {
  if (expected === null) return { kind: 'noExpected', count: 0 }
  if (received < expected) return { kind: 'remaining', count: expected - received }
  return received === expected ? { kind: 'complete', count: 0 } : { kind: 'exceeded', count: received - expected }
}

/** Phần trăm cho thanh tiến độ; `null` là không có số dự kiến để chia. */
export function receivedPercent({ received, expected }: ReceivingRequirement): number | null {
  if (expected === null || expected <= 0) return null
  return Math.min(100, Math.round((received / expected) * 100))
}
