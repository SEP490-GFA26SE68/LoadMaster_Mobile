import { ChevronDown } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { useT } from '@/lib/i18n'
import { matchesQuery } from '@/lib/list-filter'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

import { AppText } from './AppText'
import { Button } from './Button'
import { ChoiceGroup, type Choice } from './ChoiceGroup'
import { Sheet } from './Sheet'
import { ErrorState, LoadingState } from './StateView'
import { TextField } from './TextField'

/** Danh sách từ chừng này mục mới có ô tìm, và mỗi lần chỉ dựng chừng này mục. */
const SEARCH_FROM = 9
const SHOWN = 50

export type PickerFieldProps<T extends string> = {
  label: string
  /** Chữ của ô khi chưa chọn gì. */
  placeholder: string
  /** `undefined` là đang tải. */
  options: readonly Choice<T>[] | undefined
  value: T | undefined
  onChange: (value: T) => void
  loadingLabel?: string
  loadError?: string | undefined
  onRetry?: () => void
  /** Câu thay danh sách khi không có mục nào. */
  empty?: string
  error?: string | undefined
}

/**
 * Ô chọn một mục trong danh sách dài (ô chọn của web): chạm mở tờ danh sách, có ô tìm bỏ dấu khi danh sách dài; chọn một mục thì tờ đóng.
 * Danh sách ngắn, nhãn ngắn thì dùng thẳng `ChoiceGroup`.
 */
export function PickerField<T extends string>({ label, placeholder, options, value, onChange, error, ...list }: PickerFieldProps<T>) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [open, setOpen] = useState(false)
  const text = options?.find((option) => option.value === value)?.label ?? placeholder

  return (
    <View style={styles.field}>
      <AppText variant="label" color={colors.text2} importantForAccessibility="no">
        {label}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text}`}
        accessibilityHint={t('common.picker.hint')}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.box, error !== undefined && styles.boxError, pressed && styles.pressed]}>
        <AppText color={value === undefined ? colors.text3 : colors.text} style={styles.text}>
          {text}
        </AppText>
        <ChevronDown color={colors.text3} size={20} strokeWidth={1.5} />
      </Pressable>
      {error === undefined ? null : (
        <AppText color={colors.danger} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        footer={
          <Button variant="secondary" style={styles.text} onPress={() => setOpen(false)}>
            {t('common.close')}
          </Button>
        }>
        {open ? (
          <PickerList
            {...list}
            label={label}
            options={options}
            value={value}
            onChange={(next) => {
              setOpen(false)
              onChange(next)
            }}
          />
        ) : null}
      </Sheet>
    </View>
  )
}

type PickerListProps<T extends string> = Omit<PickerFieldProps<T>, 'placeholder' | 'error'>

function PickerList<T extends string>({ label, options, value, onChange, loadingLabel, loadError, onRetry, empty }: PickerListProps<T>) {
  const { colors } = useTheme()
  const t = useT()
  const [query, setQuery] = useState('')

  if (options === undefined) {
    if (loadError !== undefined) return <ErrorState message={loadError} onRetry={() => onRetry?.()} />
    return <LoadingState {...(loadingLabel === undefined ? {} : { label: loadingLabel })} />
  }
  if (options.length === 0 && empty !== undefined) return <AppText>{empty}</AppText>

  const matches = options.filter((option) => matchesQuery([option.label, option.description], query))
  return (
    <>
      {options.length < SEARCH_FROM ? null : (
        <TextField label={t('common.picker.search')} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
      )}
      {matches.length === 0 ? (
        <AppText accessibilityLiveRegion="polite">{t('common.picker.noMatch')}</AppText>
      ) : (
        <ChoiceGroup label={label} choices={matches.slice(0, SHOWN)} value={value} onChange={onChange} />
      )}
      {matches.length > SHOWN ? (
        <AppText color={colors.text2}>{t('common.picker.more', { shown: SHOWN, total: matches.length })}</AppText>
      ) : null}
    </>
  )
}

const useStyles = createStyles(({ colors }) => ({
  field: { gap: space[2] },
  box: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    backgroundColor: colors.bg,
  },
  boxError: { borderColor: colors.danger },
  pressed: { backgroundColor: colors.surface },
  text: { flex: 1 },
}))
