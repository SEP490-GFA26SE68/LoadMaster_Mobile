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
import type { CompanyPayrollRate } from './company-payroll-sources'
import type { PayrollGroup } from './payroll-groups'
import { earliestRatePeriod } from './rate-form'
import { RateSheet } from './RateSheet'
import { RateVersionList } from './RateVersionList'
import { useCompanyPayrollRates } from './useCompanyPayroll'

type SheetState = { readonly id: number; readonly open: boolean; readonly period: PayrollPeriodKey | null; readonly source: CompanyPayrollRate | undefined }

/**
 * Mức lương của một nhóm trong công ty (tài xế, điều phối, kho). Mỗi phiên bản bắt đầu từ một tháng; phiên bản mới từ tháng sau (công ty chưa
 * có mức nào: ngay tháng này). Nơi gọi đổi `key` khi đổi nhóm.
 */
export function CompanyPayrollRatesScreen({ group }: { readonly group: PayrollGroup }) {
  const t = useT()
  const router = useRouter()
  const query = useCompanyPayrollRates(group)
  const [sheet, setSheet] = useState<SheetState>({ id: 0, open: false, period: null, source: undefined })
  const [saved, setSaved] = useState<PayrollPeriodKey | null>(null)

  const current = currentPayrollPeriod()
  const monthLabel = (period: PayrollPeriodKey) => t('payroll.period.label', payrollPeriodParts(period))
  const back = () => (router.canGoBack() ? router.back() : router.replace(COMPANY_PAYROLL_HREF))

  function handleOpen(period: PayrollPeriodKey, source: CompanyPayrollRate | undefined) {
    setSaved(null)
    setSheet((previous) => ({ id: previous.id + 1, open: true, period, source }))
  }

  function handleNew(rates: readonly CompanyPayrollRate[]) {
    const period = earliestRatePeriod(rates, current)
    handleOpen(period, rates.find((rate) => rate.period === period) ?? rates[0])
  }

  function noticeFor(rates: readonly CompanyPayrollRate[], period: PayrollPeriodKey): string {
    if (rates.some((rate) => rate.period === period)) return t('payroll.company.rates.replaceHint', { month: monthLabel(period) })
    return t(rates.length === 0 ? 'payroll.company.rates.effectiveFirst' : 'payroll.company.rates.effectiveHint')
  }

  return (
    <Screen
      title={t(`payroll.company.${group}.ratesTitle`)}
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
        <LoadingState label={t('payroll.company.rates.loading')} shape="detail" />
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <RateVersionList group={group} rates={query.data} current={current} onEdit={(rate) => handleOpen(rate.period, rate)} />
      )}
      {sheet.period === null ? null : (
        <RateSheet
          key={sheet.id}
          group={group}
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
