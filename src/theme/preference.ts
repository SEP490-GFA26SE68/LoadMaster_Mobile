import { createStoredPreference, useStoredPreference } from '@/lib/stored-preference'

export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const

/** Sáng, Tối, hay theo chế độ của máy. */
export type ThemePreference = (typeof THEME_PREFERENCES)[number]

/** Lựa chọn "Giao diện" ở Cài đặt, của máy này. Mặc định Sáng: màn kho và tài xế đọc ngoài nắng. */
export const themePreference = createStoredPreference<ThemePreference>('theme', THEME_PREFERENCES, 'light')

export const setThemePreference = themePreference.set

/** `null` lúc chưa đọc xong kho của máy. */
export const useThemePreference = () => useStoredPreference(themePreference)
