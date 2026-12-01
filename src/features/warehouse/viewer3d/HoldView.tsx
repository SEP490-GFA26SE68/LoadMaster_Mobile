import { useIsFocused } from 'expo-router'
import { Box, Map as MapIcon, type LucideIcon } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

import type { EmbedCommand, Warehouse3DFailure } from './embed-bridge'
import { useHoldViewMode, type HoldViewModeName } from './useHoldViewMode'
import { DEFAULT_HEIGHT, Warehouse3D } from './Warehouse3D'

/** Khoá câu `warehouse3d.fallback.*` của từng lý do. */
const FALLBACK_KEY = {
  webgl: 'webgl',
  'context-lost': 'contextLost',
  scene: 'scene',
  error: 'error',
  timeout: 'timeout',
  load: 'load',
} as const satisfies Record<Warehouse3DFailure, string>

type HoldViewProps = {
  readonly tripId: string
  /** Lệnh vẽ của khung 3D (kiện đang xếp sáng lên). */
  readonly command: EmbedCommand
  /** Sơ đồ 2D lòng thùng đang có của màn. */
  readonly sketch: ReactNode
}

/**
 * Vị trí kiện ở bước xếp: công tắc hai nút 56 px "Khung 3D / Sơ đồ 2D" rồi khung 3D (mặc định) hoặc sơ đồ 2D. Khung 3D không dùng được
 * (máy không vẽ được, quá giờ, trang lỗi…) thì màn về sơ đồ 2D kèm một câu nói lý do, nút 3D mờ tới hết lần chạy app. Lựa chọn nhớ theo
 * chuyến (`useHoldViewMode`). Không bao giờ che nút của bước: chỉ thay phần hình.
 *
 * Màn khác chồng lên bước xếp (màn xem phương án 3D, màn quét…) thì khung 3D gỡ ra, chỗ của nó giữ nền tối cùng cỡ: hai WebView phần cứng
 * cùng lúc trên Android dính lớp phủ và hai bản nhúng chạy song song trên máy ít bộ nhớ. Gỡ ra không phải lỗi của khung; quay lại thì dựng lại.
 */
export function HoldView({ tripId, command, sketch }: HoldViewProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const view = useHoldViewMode(tripId)
  const focused = useIsFocused()
  return (
    <View style={styles.root}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('warehouse3d.viewMode')} style={styles.switch}>
        <ModeOption mode="3d" icon={Box} label={t('warehouse3d.view3d')} selected={view.mode === '3d'} disabled={view.failure !== null} onChoose={view.choose} />
        <ModeOption mode="2d" icon={MapIcon} label={t('warehouse3d.view2d')} selected={view.mode === '2d'} disabled={false} onChoose={view.choose} />
      </View>
      {view.mode === '2d' ? sketch : focused ? <Warehouse3D command={command} onUnavailable={view.fail} /> : <View style={styles.covered} />}
      {view.failure === null ? null : (
        <AppText color={colors.text2} accessibilityLiveRegion="polite">
          {t(`warehouse3d.fallback.${FALLBACK_KEY[view.failure]}`)}
        </AppText>
      )}
    </View>
  )
}

type ModeOptionProps = {
  readonly mode: HoldViewModeName
  readonly icon: LucideIcon
  readonly label: string
  readonly selected: boolean
  readonly disabled: boolean
  readonly onChoose: (mode: HoldViewModeName) => void
}

/** Một nút của công tắc: nút đang chọn viền cyan đậm và nền nhạt — không chỉ dựa vào màu, trình đọc màn hình đọc trạng thái chọn. */
function ModeOption({ mode, icon: Icon, label, selected, disabled, onChoose }: ModeOptionProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const fg = disabled ? colors.textDisabled : selected ? colors.primary : colors.text2
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected, disabled }}
      disabled={disabled}
      onPress={() => onChoose(mode)}
      style={[styles.option, selected && styles.selected, disabled && styles.disabled]}>
      <Icon color={fg} size={24} strokeWidth={1.5} />
      <AppText variant="label" color={fg}>
        {label}
      </AppText>
    </Pressable>
  )
}

const useStyles = createStyles(({ colors }) => ({
  root: { gap: space[3] },
  covered: { height: DEFAULT_HEIGHT, backgroundColor: colors.canvas },
  switch: { flexDirection: 'row', gap: space[2] },
  option: {
    flex: 1,
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  selected: { borderColor: colors.focus, borderWidth: 2, backgroundColor: colors.primaryBg },
  disabled: { backgroundColor: colors.border },
}))
