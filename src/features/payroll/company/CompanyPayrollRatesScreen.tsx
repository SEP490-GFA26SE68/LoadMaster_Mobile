import { useRouter } from 'expo-router'
import { ArrowLeft, SlidersHorizontal } from 'lucide-react-native'
import { useState } from 'react'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { currentPayrollPeriod, payrollPeriodParts, type PayrollPeriodKey } from '../payroll-period'
import { COMPANY_PAYROLL_HREF } from './company-payroll-routes'
import type { WarehousePayrollRate } from './company-warehouse-payroll-model'
import { earliestRatePeriod } from './rate-form'
import { RateSheet } from './RateSheet'
import { RateVersionList } from './RateVersionList'
import { useWarehousePayrollRates } from './useCompanyWarehousePayroll'

type SheetState = { readonly id: number; readonly open: boolean; readonly period: PayrollPeriodKey | null; readonly source: WarehousePayrollRate | undefined }

/**
 * Mức lương nhân viên kho của công ty (`/api/company/warehouse-payroll/rates`): lương cứng, tiền mỗi kg đã xếp, KPI tuỳ chọn. Mỗi phiên bản
 * bắt đầu từ một tháng; phiên bản mới từ tháng sau (công ty chưa có mức nào: ngay tháng này), phiên bản của tháng đã chốt không sửa được.
 */
export function CompanyPayrollRatesScreen() {
  const t = useT()
  const router = useRouter()
  const query = useWarehousePayrollRates()
  const [sheet, setSheet] = useState<SheetState>({ id: 0, open: false, period: null, source: undefined })
  const [saved, setSaved] = useState<PayrollPeriodKey | null>(null)

  const current = currentPayrollPeriod()
  const monthLabel = (period: PayrollPeriodKey) => t('payroll.period.label', payrollPeriodParts(period))
  const back = () => (router.canGoBack() ? router.back() : router.replace(COMPANY_PAYROLL_HREF))

  function handleOpen(period: PayrollPeriodKey, source: WarehousePayrollRate | undefined) {
    setSaved(null)
    setSheet((previous) => ({ id: previous.id + 1, open: true, period, source }))
  }

  function handleNew(rates: readonly WarehousePayrollRate[]) {
    const period = earliestRatePeriod(rates, current)
    handleOpen(period, rates.find((rate) => rate.period === period) ?? rates[0])
  }

  function noticeFor(rates: readonly WarehousePayrollRate[], period: PayrollPeriodKey): string {
    if (rates.some((rate) => rate.period === period)) return t('payroll.company.rates.replaceHint', { month: monthLabel(period) })
    return t(rates.length === 0 ? 'payroll.company.rates.effectiveFirst' : 'payroll.company.rates.effectiveHint')
  }

  return (
    <Screen
      title={t('payroll.company.rates.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      scroll
      refresh={{ refreshing: query.isRefetching, onRefresh: () => void query.refetch() }}
      footer={
        query.isSuccess ? (
          <Button icon={SlidersHorizontal} write onPress={() => handleNew(query.data)}>
            {t('payroll.company.rates.formTitle')}
          </Button>
        ) : undefined
      }>
      {saved === null ? null : <Banner tone="success">{t('payroll.company.rates.done', { month: monthLabel(saved) })}</Banner>}
      {query.isPending ? (
        <LoadingState label={t('payroll.company.rates.loading')} />
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <RateVersionList rates={query.data} current={current} onEdit={(rate) => handleOpen(rate.period, rate)} />
      )}
      {sheet.period === null ? null : (
        <RateSheet
          key={sheet.id}
          open={sheet.open}
          period={sheet.period}
          source={sheet.source}
          notice={noticeFor(query.data ?? [], sheet.period)}
          onClose={() => setSheet((previous) => ({ ...previous, open: false }))}
          onSaved={setSaved}
        />
      )}
    </Screen>
  )
}
