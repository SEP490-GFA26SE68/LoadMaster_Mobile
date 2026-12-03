import { ArrowRight, ArrowUp, Box, type LucideIcon } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import type { ScenePlacement } from '@/features/viewer3d/scene-input'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { OrientationFigure } from './OrientationFigure'

/**
 * Khối "Hướng đặt" của thẻ hướng dẫn (như khối cùng tên trong `PackageInstructionCard` của web): mã hướng đặt kèm câu đọc mã, hình
 * minh hoạ, rồi ba dòng nói bằng chữ điều hình vẽ — kích thước đã xoay, mũi tên đen, mũi tên xanh. Trên điện thoại hình và ba dòng xếp
 * dọc (web đặt cạnh nhau). Khối là một phần của thẻ hướng dẫn, ngăn với phần trên bằng đường mảnh — không khung con, không nền riêng; mã
 * hướng đặt và kích thước là JetBrains Mono.
 */
export function OrientationBlock({ placement }: { placement: ScenePlacement }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  return (
    <View style={styles.block}>
      <View style={styles.head}>
        <AppText color={colors.text3}>{t('warehouse.tiles.orientation')}</AppText>
        <AppText variant="heading">
          <AppText variant="heading" font="mono">
            {placement.orientation}
          </AppText>
          {` · ${t(`warehouse.orientations.${placement.orientation}`)}`}
        </AppText>
      </View>
      <OrientationFigure placement={placement} />
      <View style={styles.list}>
        <Line icon={Box} color={colors.text2} text={format.dimensions(placement.lengthCm, placement.widthCm, placement.heightCm)} code />
        <Line icon={ArrowRight} color={colors.text} text={t('warehouse.figure.doorArrow')} />
        <Line icon={ArrowUp} color={colors.primary} text={t('warehouse.figure.topArrow')} />
      </View>
    </View>
  )
}

function Line({ icon: Icon, color, text, code = false }: { icon: LucideIcon; color: string; text: string; code?: boolean }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={styles.line}>
      <Icon color={color} size={20} strokeWidth={1.5} style={styles.icon} />
      <AppText color={colors.text2} font={code ? 'mono' : undefined} style={[styles.text, code && styles.code]}>
        {text}
      </AppText>
    </View>
  )
}

const useStyles = createStyles(() => ({
  block: { gap: space[3] },
  head: { gap: space[1] },
  list: { gap: space[2] },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  icon: { marginTop: 2 },
  text: { flex: 1 },
  code: { fontVariant: ['tabular-nums'] },
}))
