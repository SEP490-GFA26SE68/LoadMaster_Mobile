import { useState } from 'react'
import { View } from 'react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { TextField } from '@/components/TextField'
import { useT } from '@/lib/i18n'

import { RECIPIENT_NAME_MAX } from './proof-model'
import { ProofPhotos } from './ProofPhotos'
import { SignaturePad } from './SignaturePad'
import type { Stroke } from './signature-png'

/** Bản nháp trên màn: chữ ký còn là nét vẽ, thành ảnh lúc lưu. */
export type ProofForm = { readonly photos: readonly string[]; readonly strokes: readonly Stroke[]; readonly recipientName: string }
export const EMPTY_FORM: ProofForm = { photos: [], strokes: [], recipientName: '' }

type ProofSheetProps = {
  readonly open: boolean
  readonly onClose: () => void
  readonly stopNumber: number
  readonly form: ProofForm
  readonly onChange: (update: (form: ProofForm) => ProofForm) => void
  /** Điểm đã có bằng chứng: lưu là thay bộ cũ. */
  readonly replaces: boolean
  readonly pending: boolean
  /** Lỗi của lần lưu vừa rồi, đã dịch. */
  readonly failure: string | null
  readonly onSave: () => void
}

/** Tờ lưu bằng chứng giao hàng của một điểm: ảnh, chữ ký, tên người nhận. Lỗi thì tờ giữ nguyên mọi thứ đã nhập. */
export function ProofSheet({ open, onClose, stopNumber, form, onChange, replaces, pending, failure, onSave }: ProofSheetProps) {
  const t = useT()
  const [drawing, setDrawing] = useState(false)
  const empty = form.photos.length === 0 && form.strokes.length === 0
  return (
    <Sheet
      open={open}
      onClose={onClose}
      busy={pending}
      scrollEnabled={!drawing}
      title={t('proof.sheet.title', { number: stopNumber })}
      description={t('proof.sheet.description')}
      footer={
        <>
          <Button variant="secondary" style={{ flex: 1 }} disabled={pending} onPress={onClose}>
            {t('proof.sheet.cancel')}
          </Button>
          <Button write="queued" style={{ flex: 1 }} loading={pending} disabled={empty} onPress={onSave}>
            {t('proof.sheet.save')}
          </Button>
        </>
      }>
      {replaces ? <Banner tone="info">{t('proof.sheet.replaces')}</Banner> : null}
      <ProofPhotos photos={form.photos} disabled={pending} onChange={(update) => onChange((current) => ({ ...current, photos: update(current.photos) }))} />
      <SignaturePad strokes={form.strokes} disabled={pending} onDrawing={setDrawing} onChange={(strokes) => onChange((current) => ({ ...current, strokes }))} />
      <TextField
        label={t('proof.recipient')}
        value={form.recipientName}
        maxLength={RECIPIENT_NAME_MAX}
        autoCapitalize="words"
        editable={!pending}
        onChangeText={(recipientName) => onChange((current) => ({ ...current, recipientName }))}
      />
      {failure === null ? null : (
        <View accessibilityRole="alert">
          <Banner tone="danger">{failure}</Banner>
        </View>
      )}
    </Sheet>
  )
}
