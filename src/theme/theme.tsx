import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { Appearance, Platform, StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native'

import { darkBadgeTones, darkColors } from './dark'
import { useThemePreference } from './preference'
import { badgeTones, colors } from './tokens'

export type Theme = {
  readonly scheme: 'light' | 'dark'
  readonly colors: { readonly [Name in keyof typeof colors]: string }
  readonly badgeTones: { readonly [Tone in keyof typeof badgeTones]: { readonly bg: string; readonly fg: string; readonly border: string } }
}

export const lightTheme: Theme = { scheme: 'light', colors, badgeTones }
export const darkTheme: Theme = { scheme: 'dark', colors: darkColors, badgeTones: darkBadgeTones }

const ThemeContext = createContext<Theme>(lightTheme)

/** Bảng màu đang dùng. Ngoài `ThemeProvider` (test của một component) là bảng sáng. */
export const useTheme = (): Theme => useContext(ThemeContext)

/** Đặt bảng màu theo lựa chọn ở Cài đặt. Máy được báo cùng lựa chọn, để bàn phím, hộp thoại của hệ điều hành cùng sáng hay cùng tối. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = useThemePreference()
  const device = useColorScheme()
  const scheme = preference === 'system' ? device : preference

  useEffect(() => {
    // Web không có lệnh này
    if (preference === null || Platform.OS === 'web') return
    Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference)
  }, [preference])

  return <ThemeContext value={scheme === 'dark' ? darkTheme : lightTheme}>{children}</ThemeContext>
}

type NamedStyles<T> = { [Name in keyof T]: ViewStyle | TextStyle | ImageStyle }

/**
 * `StyleSheet.create` theo bảng màu: khai ở cấp module `const useStyles = createStyles(({ colors }) => ({ … }))`, gọi `useStyles()` trong
 * component. Mỗi bảng màu dựng một lần rồi dùng lại.
 */
export function createStyles<T extends NamedStyles<T>>(build: (theme: Theme) => T & NamedStyles<T>): () => T {
  const built = new Map<Theme, T>()
  const stylesOf = (theme: Theme): T => {
    const known = built.get(theme)
    if (known) return known
    const styles = StyleSheet.create<T>(build(theme))
    built.set(theme, styles)
    return styles
  }
  return function useStyles() {
    return stylesOf(useTheme())
  }
}
