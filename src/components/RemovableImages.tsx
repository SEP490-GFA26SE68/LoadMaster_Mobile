import { Trash2 } from 'lucide-react-native'
import { Image, View } from 'react-native'

import { createStyles } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { IconButton } from './IconButton'

type RemovableImagesProps = {
  readonly images: readonly string[]
  /** Tên nút xoá của ảnh thứ `index` (đếm từ 1). */
  readonly removeLabel: (index: number) => string
  readonly disabled?: boolean
  /** Vị trí (đếm từ 0) của ảnh cần bỏ. */
  readonly onRemove: (at: number) => void
}

/** Ảnh vừa chọn của một form, mỗi ảnh một nút xoá. Không có ảnh thì không vẽ gì. */
export function RemovableImages({ images, removeLabel, disabled = false, onRemove }: RemovableImagesProps) {
  const styles = useStyles()
  if (images.length === 0) return null
  return (
    <View style={styles.row}>
      {images.map((uri, at) => (
        <View key={at} style={styles.tile}>
          <Image source={{ uri }} style={styles.image} resizeMode="cover" accessible={false} />
          <IconButton icon={Trash2} label={removeLabel(at + 1)} disabled={disabled} onPress={() => onRemove(at)} />
        </View>
      ))}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  tile: { alignItems: 'center', gap: space[1] },
  image: { width: 88, height: 88, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
}))
