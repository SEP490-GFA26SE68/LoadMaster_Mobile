import { useRouter } from 'expo-router'
import { Calculator, Lock, LockOpen, SlidersHorizontal, Trash2 } from 'lucide-react-native'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Screen } from '@/components/Screen'
import { SkyActions } from '@/components/SkyActions'
import { SkyTabs } from '@/components/SkyTabs'
import { ErrorState, LoadingState } from '@/components/StateView'
import { AssistantButton } from '@/features/assistant/AssistantButton'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { space } from '@/theme/tokens'

import type { PayrollPeriodKey } from '../payroll-period'
import { PayrollDraftNotice } from '../PayrollSummaryCard'
import { usePayrollPeriod } from '../usePayrollPeriod'
import { rateForPeriod } from './board-people'
import { companyPayrollPersonHref, companyPayrollRatesHref } from './company-payroll-routes'
import { CompanyPayrollNotCalculated, CompanyPayrollTotals } from './CompanyPayrollBoard'
import { CompanyPersonList } from './CompanyPersonList'
import { ConfirmPeriodSheet, type ConfirmAction } from './ConfirmPeriodSheet'
import { PAYROLL_GROUPS, type PayrollGroup } from './payroll-groups'
import { useCompanyPayrollPeriod, useCompanyPayrollRates, usePeriodAction, type PeriodAction } from './useCompanyPayroll'

type Outcome = { readonly group: PayrollGroup; readonly period: PayrollPeriodKey; readonly tone: 'success' | 'danger'; readonly text: string }

/**
 * Tab Bảng lương của quản lý công ty: ba nhóm Tài xế · Điều phối · Kho dùng chung một kỳ tháng (không quá tháng này). Mỗi nhóm tính ra bản
 * nháp, tính lại, xoá bản nháp, chốt và đổi về bản nháp; danh sách người mở phiếu của từng người. Chốt, mở chốt và xoá đều hỏi lại.
 */
export function CompanyPayrollScreen() {
  const t = useT()
  const router = useRouter()
  const { period, periodLabel, actions, below } = usePayrollPeriod()
  const [group, setGroup] = useState<PayrollGroup>('driver')
  const query = useCompanyPayrollPeriod(group, period)
  const rates = useCompanyPayrollRates(group)
  const run = usePeriodAction()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [ask, setAsk] = useState<{ id: number; action: ConfirmAction; open: boolean }>({ id: 0, action: 'lock', open: false })

  const board = query.data ?? null
  const ready = query.isSuccess
  // Chưa đọc được mức lương thì vẫn cho tính: máy chủ là nơi quyết
  const hasRate = rates.data === undefined || rateForPeriod(rates.data, period) !== undefined
  const needsRate = ready && board === null && !hasRate
  const shown = outcome !== null && outcome.group === group && outcome.period === period ? outcome : null
  const running = run.isPending && run.variables.group === group ? run.variables.action : null

  async function perform(action: PeriodAction): Promise<string | null> {
    setOutcome(null)
    try {
      await run.mutateAsync({ group, action, period })
      setOutcome({ group, period, tone: 'success', text: t(`payroll.company.done.${action}`) })
      return null
    } catch (error) {
      return dataErrorMessage(error, t)
    }
  }

  async function handleCalculate() {
    const failure = await perform('calculate')
    if (failure !== null) setOutcome({ group, period, tone: 'danger', text: failure })
  }

  const handleAsk = (action: ConfirmAction) => setAsk((previous) => ({ id: previous.id + 1, action, open: true }))
  const refresh = () => void Promise.all([query.refetch(), rates.refetch()])

  const ratesButton = (
    <Button variant={needsRate ? 'primary' : 'secondary'} icon={SlidersHorizontal} onPress={() => router.push(companyPayrollRatesHref(group))}>
      {t(`payroll.company.${group}.ratesTitle`)}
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
      hero={
        <View style={styles.hero}>
          <SkyTabs
            label={t('payroll.company.groupLabel')}
            options={PAYROLL_GROUPS.map((value) => ({ value, label: t(`payroll.company.groups.${value}`) }))}
            selected={group}
            onPress={setGroup}
          />
          {ready && board !== null ? <CompanyPayrollTotals board={board} periodLabel={periodLabel} /> : null}
        </View>
      }
      scroll
      refresh={{ refreshing: query.isRefetching && !run.isPending, onRefresh: refresh }}
      footer={footer()}>
      {shown === null ? null : <Banner tone={shown.tone}>{shown.text}</Banner>}
      {query.isPending ? (
        <LoadingState label={t('payroll.company.loading')} shape="list" />
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : board === null ? (
        <CompanyPayrollNotCalculated group={group} periodLabel={periodLabel} hasRate={hasRate} />
      ) : (
        <>
          <PayrollDraftNotice status={board.status} notice={t(`payroll.company.${group}.draftNotice`)} />
          <CompanyPersonList
            board={board}
            rates={rates.data ?? []}
            onOpen={(personId) => router.push(companyPayrollPersonHref(group, personId, period))}
          />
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
        group={group}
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

const styles = StyleSheet.create({
  // Nhóm lương nằm trên dải trời cùng phần tổng: đổi nhóm là đổi con số ngay bên dưới nó
  hero: { gap: space[5] },
})
