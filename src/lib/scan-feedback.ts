import { Platform, Vibration } from 'react-native'

import { createStoredPreference, useStoredPreference } from './stored-preference'

/** Một nhịp ngắn khi đúng; hai nhịp khi sai. iOS cố định độ dài mỗi nhịp, mảng chỉ là khoảng chờ giữa các nhịp. */
const SUCCESS_MS = 60
const FAILURE_PATTERN = Platform.OS === 'ios' ? [0, 500] : [0, 120, 80, 120]

type ScanVibration = 'on' | 'off'

/** Công tắc "Rung khi quét mã" ở Cài đặt, của máy này; mặc định bật. */
const preference = createStoredPreference<ScanVibration>('scanVibration', ['on', 'off'], 'on')

export const loadScanVibration = preference.load
export const setScanVibration = preference.set
export const useScanVibration = () => useStoredPreference(preference)

/**
 * Rung sau mỗi lần đối chiếu hay tra mã, để người ở kho (đeo găng, nhìn kiện chứ không nhìn màn) biết ngay đúng hay sai. Chỉ báo thêm:
 * câu kết quả trên màn vẫn đủ.
 */
export async function scanBuzz(success: boolean): Promise<void> {
  if ((await loadScanVibration()) === 'off') return
  Vibration.vibrate(success ? SUCCESS_MS : FAILURE_PATTERN)
}
