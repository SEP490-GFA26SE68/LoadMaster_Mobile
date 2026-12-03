import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native'
import { useId, useState } from 'react'
import { Platform, Pressable, TextInput, View, type TextInputProps } from 'react-native'

import { useT } from '@/lib/i18n'
import { useFontFamily } from '@/theme/fonts'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH, type as scale } from '@/theme/tokens'

import { AppText } from './AppText'

export type TextFieldProps = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  label: string
  /** Biểu tượng minh hoạ ở đầu ô */
  icon?: LucideIcon
  /** Gợi ý dưới ô (chữ phụ); có lỗi thì câu lỗi thay chỗ gợi ý. Trình đọc màn hình đọc gợi ý sau tên ô. */
  hint?: string
  error?: string | undefined
  /** Ô mật khẩu: che chữ, kèm nút hiện / ẩn. */
  secure?: boolean
  /** Mã (mã kiện, mã QR): chữ số cùng bề rộng. */
  code?: boolean
}

/** Ô nhập có nhãn phía trên, gợi ý hoặc câu lỗi phía dưới. Tên truy cập của ô là chữ nhãn. `multiline` cho ghi chú nhiều dòng. */
export function TextField({
  label,
  icon: Icon,
  hint,
  error,
  secure = false,
  code = false,
  multiline = false,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const labelId = useId()
  const [focused, setFocused] = useState(false)
  const [revealed, setRevealed] = useState(false)
  // Chữ đang gõ: Be Vietnam Pro 400 như chữ thân; ô mã dùng JetBrains Mono như mã in trên màn
  const fontFamily = useFontFamily(code ? 'mono' : 'text', code ? '500' : '400')

  return (
    <View style={styles.field}>
      <AppText variant="label" color={colors.text2} nativeID={labelId}>
        {label}
      </AppText>
      <View style={[styles.box, focused && styles.boxFocused, error !== undefined && styles.boxError]}>
        {Icon !== undefined && (
          <View style={styles.iconContainer} pointerEvents="none">
            <Icon
              size={20}
              color={focused ? colors.primary : error !== undefined ? colors.danger : colors.text3}
              strokeWidth={1.8}
            />
          </View>
        )}
        <TextInput
          accessibilityLabel={label}
          accessibilityLabelledBy={labelId}
          {...(hint === undefined ? {} : { accessibilityHint: hint })}
          aria-invalid={error !== undefined}
          placeholderTextColor={colors.text3}
          multiline={multiline}
          {...rest}
          secureTextEntry={secure && !revealed}
          // Đang hiện mật khẩu thì không để bàn phím gợi ý hay tự sửa chữ
          {...(secure ? { autoCorrect: false, spellCheck: false, autoCapitalize: 'none' as const } : {})}
          onFocus={(event) => {
            setFocused(true)
            onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            onBlur?.(event)
          }}
          style={[
            styles.input,
            Icon !== undefined && styles.inputWithIcon,
            multiline && styles.multiline,
            code && styles.code,
            fontFamily !== undefined && { fontFamily },
          ]}
        />
        {secure && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(revealed ? 'auth.passwordToggle.hide' : 'auth.passwordToggle.show')}
            accessibilityState={{ selected: revealed }}
            onPress={() => setRevealed((value) => !value)}
            style={styles.toggle}>
            {revealed ? <EyeOff color={colors.text2} size={24} strokeWidth={1.5} /> : <Eye color={colors.text2} size={24} strokeWidth={1.5} />}
          </Pressable>
        )}
      </View>
      {error !== undefined ? (
        <AppText color={colors.danger} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint !== undefined ? (
        <AppText color={colors.text3}>{hint}</AppText>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  field: { gap: space[1] },
  box: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    backgroundColor: colors.bg,
    ...Platform.select({
      web: {
        outlineStyle: 'none' as any,
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
      } as any,
    }),
  },
  boxFocused: {
    borderColor: colors.focus,
    borderWidth: 1.5,
    ...Platform.select({
      web: {
        boxShadow: '0 0 0 3px rgba(0, 169, 187, 0.2)',
      } as any,
      ios: {
        shadowColor: colors.focus,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.25,
        shadowRadius: 3,
      },
    }),
  },
  boxError: {
    borderColor: colors.danger,
    ...Platform.select({
      web: {
        boxShadow: '0 0 0 3px rgba(219, 66, 65, 0.2)',
      } as any,
    }),
  },
  iconContainer: {
    paddingLeft: space[3],
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minHeight: TOUCH,
    paddingHorizontal: space[3],
    color: colors.text,
    fontSize: scale.body.fontSize,
    ...Platform.select({
      web: {
        outlineStyle: 'none' as any,
        outlineWidth: 0,
      },
    }),
  },
  inputWithIcon: {
    paddingLeft: space[2],
  },
  // Ghi chú: ba dòng, chữ bắt đầu từ trên
  multiline: { minHeight: 96, paddingVertical: space[3], textAlignVertical: 'top' },
  code: { fontVariant: ['tabular-nums'] },
  toggle: {
    width: TOUCH,
    height: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        outlineStyle: 'none' as any,
      },
    }),
  },
}))
