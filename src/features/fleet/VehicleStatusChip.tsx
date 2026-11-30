import { Chip } from '@/components/Chip'
import { useT, type TFunction } from '@/lib/i18n'
import type { VehicleStatus } from '@/lib/mock-db'
import type { BadgeTone } from '@/theme/tokens'

/** Tông như chip trạng thái xe của web: sẵn sàng xanh lá, đang phục vụ chuyến xanh lam, bảo dưỡng và ngừng sử dụng xám. */
const TONE: Readonly<Record<VehicleStatus, BadgeTone>> = { available: 'success', in_use: 'azure', maintenance: 'neutral', retired: 'neutral' }

export function vehicleStatusLabel(status: VehicleStatus, t: TFunction): string {
  return status === 'retired' ? t('officeServer.overview.retired') : t(`overview.fleetStatus.${status}`)
}

export function VehicleStatusChip({ status }: { status: VehicleStatus }) {
  const t = useT()
  return <Chip tone={TONE[status]} label={vehicleStatusLabel(status, t)} />
}
