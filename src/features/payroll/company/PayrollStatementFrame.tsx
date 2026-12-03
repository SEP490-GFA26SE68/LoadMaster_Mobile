import type { UseQueryResult } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import type { ReactNode } from 'react'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { payrollPeriodParts, type PayrollPeriodKey } from '../payroll-period'
import { COMPANY_PAYROLL_HREF } from './company-payroll-routes'
import type { PayrollGroup } from './payroll-groups'

type PayrollStatementFrameProps<T> = {
  readonly group: PayrollGroup
  readonly query: UseQueryResult<T>
  /** Câu của lần lưu vừa xong trên phiếu này. */
  readonly saved: string | null
  readonly children: (statement: T) => ReactNode
  /** Phần tổng của phiếu đặt trên dải trời (`hero` của `Screen`); trả `undefined` khi phiếu chưa tính. */
  readonly hero?: (statement: T) => ReactNode
}

/** Khung phiếu lương của một người, quản lý công ty mở từ bảng lương: thanh đầu, tải, lỗi, câu đã lưu. */
export function PayrollStatementFrame<T>({ group, query, saved, children, hero }: PayrollStatementFrameProps<T>) {
  const t = useT()
  const router = useRouter()

  function handleBack() {
    if (router.canGoBack()) router.back()
    else router.replace(COMPANY_PAYROLL_HREF)
  }

  return (
    <Screen
      title={t(`payroll.company.${group}.statementTitle`)}
      leading={<IconButton icon={ArrowLeft} label={t('common.back')} tone="sky" onPress={handleBack} />}
      hero={query.data === undefined || hero === undefined ? undefined : hero(query.data)}
      scroll
      refresh={{ refreshing: query.isRefetching, onRefresh: () => void query.refetch() }}>
      {saved === null ? null : <Banner tone="success">{saved}</Banner>}
      {query.data !== undefined ? (
        // Đọc lại hỏng thì giữ phiếu đang có: gỡ phiếu là mất số đang nhập dở trong tờ mở từ nó
        <>
          {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
          {children(query.data)}
        </>
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('payroll.loading')} shape="detail" />
      )}
    </Screen>
  )
}

type UncalculatedPersonProps = { readonly group: PayrollGroup; readonly name: string | null; readonly period: PayrollPeriodKey }

/** Người chưa có dòng nào trong bảng lương của kỳ. */
export function UncalculatedPerson({ group, name, period }: UncalculatedPersonProps) {
  const { colors } = useTheme()
  const t = useT()
  const router = useRouter()
  return (
    <Card>
      <Chip tone="neutral" label={t('payroll.status.UNCALCULATED')} />
      <AppText variant="heading" accessibilityRole="header">
        {name ?? t('payroll.period.label', payrollPeriodParts(period))}
      </AppText>
      <AppText color={colors.text2}>{t(`payroll.company.${group}.uncalculated`)}</AppText>
      <Button variant="secondary" onPress={() => router.replace(COMPANY_PAYROLL_HREF)}>
        {t('payroll.company.back')}
      </Button>
    </Card>
  )
}
