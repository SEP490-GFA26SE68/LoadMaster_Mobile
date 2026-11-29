import { useRouter } from 'expo-router'
import { ArrowLeft, BadgeDollarSign } from 'lucide-react-native'
import { useState } from 'react'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useFormat, useT } from '@/lib/i18n'
import { colors } from '@/theme/tokens'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import { WarehousePayrollBreakdownCard, WarehousePayrollSummaryCard, WarehousePayrollTripList } from '../WarehousePayrollCards'
import { BaseSalarySheet } from './BaseSalarySheet'
import { COMPANY_PAYROLL_HREF } from './company-payroll-routes'
import { useWarehousePayrollWorker } from './useCompanyWarehousePayroll'

type CompanyWorkerPayrollScreenProps = {
  readonly workerId: string
  readonly period: PayrollPeriodKey
}

/**
 * Phiếu lương một nhân viên kho trong một kỳ, quản lý công ty mở từ bảng lương (`GET …/periods/{period}/workers/{workerId}`, kể cả kỳ còn
 * nháp); đặt được lương cứng riêng cho người đó từ tháng sau.
 */
export function CompanyWorkerPayrollScreen({ workerId, period }: CompanyWorkerPayrollScreenProps) {
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const query = useWarehousePayrollWorker(period, workerId)
  const [sheet, setSheet] = useState({ id: 0, open: false })
  const [savedVnd, setSavedVnd] = useState<number | null>(null)

  const statement = query.data
  const nextPeriod = shiftPayrollPeriod(currentPayrollPeriod(), 1)
  const monthLabel = (key: PayrollPeriodKey) => t('payroll.period.label', payrollPeriodParts(key))
  const back = () => (router.canGoBack() ? router.back() : router.replace(COMPANY_PAYROLL_HREF))

  function handleOpen() {
    setSavedVnd(null)
    setSheet((previous) => ({ id: previous.id + 1, open: true }))
  }

  return (
    <Screen
      title={t('payroll.company.worker.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      scroll
      refresh={{ refreshing: query.isRefetching, onRefresh: () => void query.refetch() }}>
      {savedVnd === null ? null : (
        <Banner tone="success">{t('payroll.company.baseSalary.done', { amount: format.currency(savedVnd), month: monthLabel(nextPeriod) })}</Banner>
      )}
      {query.isPending ? (
        <LoadingState label={t('payroll.loading')} />
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : query.data.calculated ? (
        <>
          <WarehousePayrollSummaryCard statement={query.data} />
          <WarehousePayrollBreakdownCard statement={query.data} />
          <WarehousePayrollTripList trips={query.data.trips} empty={t('payroll.company.worker.tripsEmpty')} />
        </>
      ) : (
        <Card>
          <Chip tone="neutral" label={t('payroll.status.UNCALCULATED')} />
          <AppText variant="heading" accessibilityRole="header">
            {query.data.workerName ?? monthLabel(period)}
          </AppText>
          <AppText color={colors.text2}>{t('payroll.company.worker.uncalculated')}</AppText>
          <Button variant="secondary" onPress={() => router.replace(COMPANY_PAYROLL_HREF)}>
            {t('payroll.company.worker.back')}
          </Button>
        </Card>
      )}
      {statement === undefined || statement.workerName === null ? null : (
        <>
          <Button variant="secondary" icon={BadgeDollarSign} write onPress={handleOpen}>
            {t('payroll.company.baseSalary.action')}
          </Button>
          <BaseSalarySheet
            key={sheet.id}
            open={sheet.open}
            workerId={workerId}
            workerName={statement.workerName}
            period={nextPeriod}
            currentVnd={statement.baseSalaryVnd}
            onClose={() => setSheet((previous) => ({ ...previous, open: false }))}
            onSaved={setSavedVnd}
          />
        </>
      )}
    </Screen>
  )
}
