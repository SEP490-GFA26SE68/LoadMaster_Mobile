import { useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'

import { useT } from '@/lib/i18n'
import { colors, radius, space } from '@/theme/tokens'

import { ImageViewer } from './ImageViewer'

/** Ảnh của một yêu cầu hay một lần trả lời, thu nhỏ; chạm ảnh nào mở ảnh đó cỡ lớn. Không có ảnh thì không vẽ gì. */
export function AttachmentStrip({ images }: { readonly images: readonly string[] | undefined }) {
  const t = useT()
  const [opened, setOpened] = useState<number | null>(null)
  if (images === undefined || images.length === 0) return null
  const openedUri = opened === null ? undefined : images[opened]
  return (
    <>
      <View style={styles.row}>
        {images.map((uri, index) => (
          <Pressable
            key={index}
            accessibilityRole="button"
            accessibilityLabel={t('support.attachments.open', { index: index + 1 })}
            onPress={() => setOpened(index)}
            style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
            <Image source={{ uri }} style={styles.image} resizeMode="cover" accessible={false} />
          </Pressable>
        ))}
      </View>
      {opened === null || openedUri === undefined ? null : (
        <ImageViewer uri={openedUri} label={t('support.attachments.preview', { index: opened + 1 })} onClose={() => setOpened(null)} />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  tile: { borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.surface },
  pressed: { borderColor: colors.primary },
  image: { width: 88, height: 88 },
})
