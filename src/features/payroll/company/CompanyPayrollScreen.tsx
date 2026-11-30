import { useRouter } from 'expo-router'
import { Calculator, Lock, LockOpen, SlidersHorizontal, Trash2 } from 'lucide-react-native'
import { useState } from 'react'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Screen } from '@/components/Screen'
import { SkyActions } from '@/components/SkyActions'
import { ErrorState, LoadingState } from '@/components/StateView'
import { AssistantButton } from '@/features/assistant/AssistantButton'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { comparePayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import { usePayrollPeriod } from '../usePayrollPeriod'
import { COMPANY_PAYROLL_RATES_HREF, companyPayrollWorkerHref } from './company-payroll-routes'
import { CompanyPayrollNotCalculated, CompanyPayrollTotals } from './CompanyPayrollBoard'
import { CompanyWorkerList } from './CompanyWorkerList'
import { ConfirmPeriodSheet, type ConfirmAction } from './ConfirmPeriodSheet'
import { usePeriodAction, useWarehousePayrollPeriod, useWarehousePayrollRates, type PeriodAction } from './useCompanyWarehousePayroll'

type Outcome = { readonly period: PayrollPeriodKey; readonly tone: 'success' | 'danger'; readonly text: string }

/**
 * Tab Bảng lương kho của quản lý công ty (`/api/company/warehouse-payroll/periods/*`): chọn kỳ tháng (không quá tháng này), tính ra bản nháp,
 * tính lại, xoá bản nháp, chốt và đổi về bản nháp; danh sách nhân viên kho mở phiếu của từng người. Chốt, mở chốt và xoá đều hỏi lại.
 */
export function CompanyPayrollScreen() {
  const t = useT()
  const router = useRouter()
  const { period, periodLabel, actions, below } = usePayrollPeriod()
  const query = useWarehousePayrollPeriod(period)
  const rates = useWarehousePayrollRates()
  const run = usePeriodAction()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [ask, setAsk] = useState<{ id: number; action: ConfirmAction; open: boolean }>({ id: 0, action: 'lock', open: false })

  const board = query.data ?? null
  const ready = query.isSuccess
  // Chưa đọc được mức lương thì vẫn cho tính: máy chủ là nơi quyết
  const hasRate = rates.data === undefined || rates.data.some((rate) => comparePayrollPeriod(rate.period, period) <= 0)
  const needsRate = ready && board === null && !hasRate
  const shown = outcome !== null && outcome.period === period ? outcome : null
  const running = run.isPending ? run.variables.action : null

  async function perform(action: PeriodAction): Promise<string | null> {
    setOutcome(null)
    try {
      await run.mutateAsync({ action, period })
      setOutcome({ period, tone: 'success', text: t(`payroll.company.done.${action}`) })
      return null
    } catch (error) {
      return dataErrorMessage(error, t)
    }
  }

  async function handleCalculate() {
    const failure = await perform('calculate')
    if (failure !== null) setOutcome({ period, tone: 'danger', text: failure })
  }

  const handleAsk = (action: ConfirmAction) => setAsk((previous) => ({ id: previous.id + 1, action, open: true }))
  const refresh = () => void Promise.all([query.refetch(), rates.refetch()])

  const ratesButton = (
    <Button variant={needsRate ? 'primary' : 'secondary'} icon={SlidersHorizontal} onPress={() => router.push(COMPANY_PAYROLL_RATES_HREF)}>
      {t('payroll.company.actions.rates')}
    </Button>
  )

  function footer() {
    if (!ready) return undefined
    if (needsRate) return ratesButton
    if (board === null) {
      return (
        <Button icon={Calculator} write loading={running === 'calculate'} disabled={run.isPending} onPress={() => void handleCalculate()}>
          {t('payroll.company.actions.calculate')}
        </Button>
      )
    }
    return board.status === 'DRAFT' ? (
      <Button icon={Lock} write disabled={run.isPending} onPress={() => handleAsk('lock')}>
        {t('payroll.company.actions.lock')}
      </Button>
    ) : (
      <Button variant="secondary" icon={LockOpen} write disabled={run.isPending} onPress={() => handleAsk('unlock')}>
        {t('payroll.company.actions.unlock')}
      </Button>
    )
  }

  return (
    <Screen
      title={t('payroll.company.title')}
      actions={
        <SkyActions>
          {actions}
          <AssistantButton page="/bang-luong" title={t('payroll.company.title')} />
        </SkyActions>
      }
      below={below}
      scroll
      refresh={{ refreshing: query.isRefetching && !run.isPending, onRefresh: refresh }}
      footer={footer()}>
      {shown === null ? null : <Banner tone={shown.tone}>{shown.text}</Banner>}
      {query.isPending ? (
        <LoadingState label={t('payroll.company.loading')} />
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : board === null ? (
        <CompanyPayrollNotCalculated periodLabel={periodLabel} hasRate={hasRate} />
      ) : (
        <>
          <CompanyPayrollTotals board={board} periodLabel={periodLabel} />
          <CompanyWorkerList workers={board.workers} onOpen={(workerId) => router.push(companyPayrollWorkerHref(workerId, period))} />
          {board.status === 'DRAFT' ? (
            <>
              <Button variant="secondary" icon={Calculator} write loading={running === 'calculate'} disabled={run.isPending} onPress={() => void handleCalculate()}>
                {t('payroll.company.actions.recalculate')}
              </Button>
              <Button variant="secondary" icon={Trash2} write disabled={run.isPending} onPress={() => handleAsk('deleteDraft')}>
                {t('payroll.company.actions.deleteDraft')}
              </Button>
            </>
          ) : null}
        </>
      )}
      {needsRate ? null : ratesButton}
      <ConfirmPeriodSheet
        key={ask.id}
        action={ask.action}
        open={ask.open}
        periodLabel={periodLabel}
        pending={run.isPending}
        onClose={() => setAsk((previous) => ({ ...previous, open: false }))}
        onConfirm={() => perform(ask.action)}
      />
    </Screen>
  )
}
