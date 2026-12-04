import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { DispatcherPayrollCards, DispatcherPayrollHero } from './DispatcherPayrollCards'
import { PayrollUncalculatedCard } from './PayrollUncalculatedCard'
import { usePayrollPeriod } from './usePayrollPeriod'
import { useMyDispatcherPayroll } from './usePayrollQueries'

/**
 * Màn Phiếu lương của điều phối viên (`GET /api/dispatcher/payroll`), cùng bố cục với phiếu lương tài xế và kho: chọn kỳ tháng, tổng lương,
 * từng khoản (lương cứng, tăng ca, KPI). Máy chủ cho xem cả bản nháp: thẻ tổng nói số còn đổi tới khi quản lý chốt kỳ.
 */
export function DispatcherPayrollScreen() {
  const t = useT()
  const { period, periodLabel, handlePrevious, actions, below } = usePayrollPeriod()
  const query = useMyDispatcherPayroll(period)

  return (
    <Screen
      title={t('payroll.title')}
      actions={actions}
      below={below}
      hero={query.data?.calculated === true ? <DispatcherPayrollHero statement={query.data} /> : undefined}
      scroll
      refresh={{ refreshing: query.isRefetching, onRefresh: () => void query.refetch() }}>
      {query.isPending ? (
        <LoadingState label={t('payroll.loading')} shape="detail" />
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : query.data.calculated ? (
        <DispatcherPayrollCards statement={query.data} />
      ) : (
        <PayrollUncalculatedCard
          periodLabel={periodLabel}
          description={t(`payroll.dispatcher.uncalculated.${query.data.status ?? 'none'}`)}
          onPrevious={handlePrevious}
        />
      )}
    </Screen>
  )
}
