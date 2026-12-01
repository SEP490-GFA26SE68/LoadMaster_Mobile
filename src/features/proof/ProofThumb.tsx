import { RefreshCw } from 'lucide-react-native'
import { useState } from 'react'
import { ActivityIndicator, Image, Pressable, View } from 'react-native'

import { ImageViewer } from '@/components/ImageViewer'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius } from '@/theme/tokens'

import { useProofFile } from './useProofQueries'

const SIDE = 88

type ProofThumbProps = {
  readonly tripId: string
  readonly fileId: string
  readonly name: string
  /** Hiện trọn hình trong ô (chữ ký rộng ngang) thay vì cắt cho đầy ô. */
  readonly whole?: boolean
}

/** Một ảnh hoặc chữ ký thu nhỏ: tự tải tệp của mình, chạm mở cỡ lớn; tải lỗi thì ô là nút tải lại đúng tệp đó. */
export function ProofThumb({ tripId, fileId, name, whole = false }: ProofThumbProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [open, setOpen] = useState(false)
  const { data: uri, isFetching, refetch } = useProofFile(tripId, fileId)

  if (uri === undefined) {
    return isFetching ? (
      <View accessible accessibilityRole="progressbar" accessibilityLabel={t('proof.card.loading', { name })} style={[styles.tile, styles.empty]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    ) : (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('proof.card.retry', { name })}
        onPress={() => void refetch()}
        style={({ pressed }) => [styles.tile, styles.empty, pressed && styles.pressed]}>
        <RefreshCw color={colors.text2} size={24} strokeWidth={1.5} />
      </Pressable>
    )
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('proof.card.open', { name })}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
        <Image source={{ uri }} style={styles.image} resizeMode={whole ? 'contain' : 'cover'} accessible={false} />
      </Pressable>
      {open ? <ImageViewer uri={uri} label={name} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

const useStyles = createStyles(({ colors }) => ({
  tile: { borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.surface },
  empty: { width: SIDE + 2, height: SIDE + 2, alignItems: 'center', justifyContent: 'center' },
  pressed: { borderColor: colors.primary },
  image: { width: SIDE, height: SIDE },
}))
