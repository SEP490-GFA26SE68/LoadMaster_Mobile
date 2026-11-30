import { requirementStatusOf, type RequirementDto } from '@/features/requirements/requirements-http-dto'

import type { ReceivingRequirement } from './customers-model'

/** `DeliveryRequirementResponse` của máy chủ, phần màn Khách gửi hàng đọc. */
export type ShippingRequirementDto = Pick<
  RequirementDto,
  'id' | 'customerName' | 'destination' | 'status' | 'expectedPackageCount' | 'packageIds' | 'shortDelivered' | 'tripId'
> & {
  readonly customerId?: number | null
  /** Máy chủ cũ không trả: đếm kiện của yêu cầu. */
  readonly receivedPackageCount?: number | null
}

export function customerRowOf(dto: ShippingRequirementDto): {
  customerId: string | null
  customerName: string | null
  requirement: ReceivingRequirement
} {
  return {
    customerId: dto.customerId === null || dto.customerId === undefined ? null : String(dto.customerId),
    customerName: dto.customerName?.trim() || null,
    requirement: {
      id: String(dto.id),
      destination: dto.destination,
      status: requirementStatusOf(dto),
      received: dto.receivedPackageCount ?? dto.packageIds?.length ?? 0,
      expected: dto.expectedPackageCount ?? null,
    },
  }
}
