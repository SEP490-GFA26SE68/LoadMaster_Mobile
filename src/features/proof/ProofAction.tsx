import { Camera, CircleCheck, CloudUpload } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import type { StopKey } from '@/features/driver/driver-model'
import { dataErrorMessage, useT, type TFunction } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { dataUrlOfBytes } from './data-url'
import type { TripProof } from './proof-model'
import { EMPTY_FORM, ProofSheet, type ProofForm } from './ProofSheet'
import { PAD_RATIO } from './SignaturePad'
import { signaturePng } from './signature-png'
import { useSaveProof } from './useProofQueries'

const draftOf = ({ photos, strokes, recipientName }: ProofForm) => ({
  photos,
  signature: strokes.length === 0 ? null : dataUrlOfBytes(signaturePng(strokes, { width: 1, height: PAD_RATIO }), 'image/png'),
  recipientName,
})

function summaryOf({ photoIds, signatureId, recipientName }: TripProof, t: TFunction): string {
  return [
    ...(photoIds.length === 0 ? [] : [t('proof.summary.photos', { count: photoIds.length })]),
    ...(signatureId === null ? [] : [t('proof.summary.signature')]),
    ...(recipientName === undefined ? [] : [t('proof.summary.recipient', { name: recipientName })]),
  ].join(' · ')
}

/**
 * Nút "Ảnh và chữ ký" của điểm đang giao và dòng nói đã lưu gì. Bản nháp sống cùng nút: đóng tờ mở lại vẫn còn, sang điểm khác là bản mới
 * (nơi gọi đặt `key` theo điểm). Không bắt buộc — hoàn tất điểm không chờ nó.
 */
export function ProofAction({ tripId, stop, saved, queued }: { tripId: string; stop: StopKey; saved: TripProof | undefined; queued: boolean }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<ProofForm>(EMPTY_FORM)
  const save = useSaveProof(tripId, stop)

  return (
    <View style={styles.group}>
      <Button
        variant="secondary"
        icon={Camera}
        onPress={() => {
          save.reset()
          setOpen(true)
        }}>
        {t('proof.open')}
      </Button>
      {queued ? (
        <View style={styles.saved}>
          <CloudUpload color={colors.text2} size={20} strokeWidth={1.5} />
          <AppText color={colors.text2} style={styles.flex} accessibilityLiveRegion="polite">
            {t('driverOffline.proofQueued')}
          </AppText>
        </View>
      ) : saved === undefined ? null : (
        <View style={styles.saved}>
          <CircleCheck color={badgeTones.success.fg} size={20} strokeWidth={1.5} />
          <AppText color={colors.text2} style={styles.flex} accessibilityLiveRegion="polite">
            {t('proof.saved', { summary: summaryOf(saved, t) })}
          </AppText>
        </View>
      )}
      <ProofSheet
        open={open}
        onClose={() => setOpen(false)}
        stopNumber={stop.number}
        form={form}
        onChange={setForm}
        replaces={saved !== undefined || queued}
        pending={save.isPending}
        failure={save.error === null ? null : dataErrorMessage(save.error, t)}
        onSave={() =>
          save.mutate(draftOf(form), {
            onSuccess: () => {
              setOpen(false)
              setForm(EMPTY_FORM)
            },
          })
        }
      />
    </View>
  )
}

const useStyles = createStyles(() => ({
  flex: { flex: 1 },
  group: { gap: space[2] },
  saved: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
}))
