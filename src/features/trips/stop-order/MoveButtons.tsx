import { ArrowDown, ArrowUp } from 'lucide-react-native'
import { View } from 'react-native'

import { IconButton } from '@/components/IconButton'
import { useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'
import { space } from '@/theme/tokens'

type MoveButtonsProps = {
  /** Tên điểm giao, để mỗi nút có một tên đọc riêng. */
  readonly name: string
  readonly first: boolean
  readonly last: boolean
  readonly disabled: boolean
  readonly onMove: (delta: -1 | 1) => void
}

/** Hai nút 56 px đổi chỗ một điểm giao, không cần kéo thả. Xếp dọc để tên và địa chỉ của điểm còn đủ bề rộng ở điện thoại 360 px. */
export function MoveButtons({ name, first, last, disabled, onMove }: MoveButtonsProps) {
  const t = useT()
  const styles = useStyles()
  return (
    <View style={styles.column}>
      <IconButton icon={ArrowUp} label={t('stopOrder.moveEarlier', { name })} disabled={first || disabled} onPress={() => onMove(-1)} />
      <IconButton icon={ArrowDown} label={t('stopOrder.moveLater', { name })} disabled={last || disabled} onPress={() => onMove(1)} />
    </View>
  )
}

const useStyles = createStyles(() => ({
  column: { gap: space[1], paddingBottom: space[3] },
}))
