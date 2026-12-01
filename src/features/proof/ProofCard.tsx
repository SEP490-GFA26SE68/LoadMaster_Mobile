import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Card } from '@/components/Card'
import { StopDot } from '@/components/StopDot'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { TripProof } from './proof-model'
import { ProofThumb } from './ProofThumb'
import { useTripProofs } from './useProofQueries'

/**
 * Thẻ "Bằng chứng giao hàng" ở Chi tiết chuyến: mỗi điểm tài xế đã lưu một dòng — người nhận, ai lưu lúc nào, ảnh và chữ ký mở được cỡ lớn.
 * Chỉ xem. Không có gì để xem thì không có thẻ; đọc lỗi thì nói rõ, vì im lặng là nói "không có bằng chứng".
 */
export function ProofCard({ tripId, enabled }: { readonly tripId: string; readonly enabled: boolean }) {
  const t = useT()
  const query = useTripProofs(tripId, enabled)
  const proofs = enabled ? (query.data ?? []) : []
  const failed = enabled && query.isError
  if (proofs.length === 0 && !failed) return null
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('proof.card.title')}
      </AppText>
      {failed ? <Banner tone="danger">{t('proof.card.failed')}</Banner> : null}
      {proofs.map((proof) => (
        <ProofRow key={proof.stopRef} tripId={tripId} proof={proof} />
      ))}
    </Card>
  )
}

function ProofRow({ tripId, proof }: { readonly tripId: string; readonly proof: TripProof }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const time = `${format.time(proof.capturedAt)} ${format.dayMonth(proof.capturedAt)}`
  const number = proof.stopNumber
  return (
    <View style={styles.row}>
      <StopDot number={number} />
      <View style={styles.body}>
        <AppText variant="label">{proof.stopName}</AppText>
        {proof.recipientName === undefined ? null : <AppText>{t('proof.card.recipient', { name: proof.recipientName })}</AppText>}
        <AppText color={colors.text2}>
          {proof.capturedBy === undefined ? t('proof.card.capturedAt', { time }) : t('proof.card.capturedBy', { name: proof.capturedBy, time })}
        </AppText>
        <View style={styles.files}>
          {proof.photoIds.map((fileId, at) => (
            <ProofThumb key={fileId} tripId={tripId} fileId={fileId} name={t('proof.card.photo', { index: at + 1, number })} />
          ))}
          {proof.signatureId === null ? null : <ProofThumb tripId={tripId} fileId={proof.signatureId} name={t('proof.card.signature', { number })} whole />}
        </View>
      </View>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3], paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  body: { flex: 1, gap: space[1] },
  files: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], paddingTop: space[2] },
}))
