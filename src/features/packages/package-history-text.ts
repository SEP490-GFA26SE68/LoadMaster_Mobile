import type { TFunction } from '@/lib/i18n'

import type { HistoryDetail, PackageHistoryLine } from './packages-model'

/** Câu của một dòng lịch sử: mã → nhãn theo ngôn ngữ. */
export function historyText(line: PackageHistoryLine, t: TFunction): string {
  switch (line.kind) {
    case 'created':
      return t(`companyPackages.history.created.${line.source}`)
    case 'status': {
      const params = { from: t(`common.packageStatuses.${line.from}`), to: t(`common.packageStatuses.${line.to}`) }
      return line.tripId === undefined
        ? t('companyPackages.history.status', params)
        : t('companyPackages.history.statusTrip', { ...params, trip: line.tripId })
    }
    case 'flagged':
      return t('companyPackages.history.flagged', { flag: t(`common.packageFlags.${line.flag}`) })
    case 'flagCleared':
      return t('companyPackages.history.flagCleared', { flag: t(`common.packageFlags.${line.flag}`) })
    case 'action':
      return line.action === null ? t('companyPackages.history.other') : t(`companyPackages.history.actions.${line.action}`)
  }
}

/** Người làm: nhật ký máy chủ không có người là việc của hệ thống; mốc kho mẫu không rõ người thì chỉ có giờ. */
export function historyActor(line: PackageHistoryLine, t: TFunction): string | null {
  return line.actorName ?? (line.kind === 'action' ? t('companyPackages.history.system') : null)
}

export function historyDetailText(detail: HistoryDetail, t: TFunction): string {
  switch (detail.kind) {
    case 'decision':
      return t(`companyPackages.history.decisions.${detail.value}`)
    case 'outcome':
      return t(`companyPackages.history.outcomes.${detail.value}`)
    case 'issue':
      return t(`common.deliveryIssueKinds.${detail.value}`)
    case 'step':
      return t('companyPackages.history.step', { step: t(`companyTrips.verifyContexts.${detail.value}`) })
    case 'manualReason':
      return t('companyPackages.history.reason', { reason: t(`common.manualConfirmReasons.${detail.value}`) })
    case 'flag':
      return t('companyPackages.history.flag', { flag: t(`common.packageFlags.${detail.value}`) })
    case 'reason':
      return t('companyPackages.history.reason', { reason: detail.value })
  }
}
