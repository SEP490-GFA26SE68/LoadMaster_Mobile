import { Warehouse } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { View, type ViewProps } from 'react-native'

import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

type RouteNodeProps = ViewProps & {
  /** Dấu của mốc ở cột trái: số điểm trên màu điểm giao (`StopDot`) hoặc kho xuất phát (`DepotMark`). */
  readonly mark: ReactNode
  /** Mốc cuối của tuyến: không có đường nối xuống. */
  readonly last: boolean
  readonly children: ReactNode
}

/**
 * Một mốc trên sơ đồ tuyến dọc: kho xuất phát rồi điểm 1 → 2 → 3, dấu ở cột trái nối nhau bằng đường mảnh 1 px (chuỗi điểm như mockup thẻ
 * chuyến), phần chữ bên phải. Không khung, không nền riêng cho từng mốc. `ViewProps` (tên đọc, `accessible`) gắn lên cả mốc.
 */
export function RouteNode({ mark, last, children, style, ...rest }: RouteNodeProps) {
  const styles = useStyles()
  return (
    <View {...rest} style={[styles.row, style]}>
      <View style={styles.rail}>
        {mark}
        {last ? null : <View style={styles.connector} />}
      </View>
      <View style={[styles.body, !last && styles.spaced]}>{children}</View>
    </View>
  )
}

/** Dấu kho xuất phát: icon kho cùng cỡ với chấm điểm giao, không ô màu. */
export function DepotMark() {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={styles.depot}>
      <Warehouse color={colors.text2} size={20} strokeWidth={1.5} />
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: { flexDirection: 'row', gap: space[3] },
  rail: { width: 32, alignItems: 'center' },
  connector: { flex: 1, width: 1, minHeight: space[3], marginVertical: space[1], backgroundColor: colors.border },
  body: { flex: 1, minWidth: 0, gap: space[1] },
  spaced: { paddingBottom: space[4] },
  depot: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
}))
