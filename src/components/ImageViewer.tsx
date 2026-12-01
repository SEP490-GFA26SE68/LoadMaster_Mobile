import { X } from 'lucide-react-native'
import { Image, Modal, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { IconButton } from '@/components/IconButton'
import { useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'
import { space } from '@/theme/tokens'

type ImageViewerProps = { readonly uri: string; readonly label: string; readonly onClose: () => void }

/** Một ảnh cỡ lớn trên nền tối, vừa khít màn. Đóng bằng nút hoặc phím Back; hiện ngay, không chuyển động. */
export function ImageViewer({ uri, label, onClose }: ImageViewerProps) {
  const styles = useStyles()
  const t = useT()
  const insets = useSafeAreaInsets()
  return (
    <Modal visible animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View accessibilityViewIsModal style={[styles.root, { paddingTop: insets.top + space[2], paddingBottom: insets.bottom + space[2] }]}>
        <View style={styles.bar}>
          <IconButton icon={X} tone="sky" label={t('common.close')} onPress={onClose} />
        </View>
        <Image source={{ uri }} style={styles.image} resizeMode="contain" accessible accessibilityRole="image" accessibilityLabel={label} />
      </View>
    </Modal>
  )
}

const useStyles = createStyles(({ colors }) => ({
  root: { flex: 1, gap: space[2], backgroundColor: colors.sky },
  bar: { alignItems: 'flex-end', paddingHorizontal: space[4] },
  image: { flex: 1, width: '100%' },
}))
