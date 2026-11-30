import { useCameraPermissions } from 'expo-camera'
import * as Location from 'expo-location'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

import { isForeground } from '@/data/app-focus'

/** `null`: máy chưa trả lời. */
export type DevicePermissions = { readonly camera: boolean | null; readonly location: boolean | null }

/**
 * Quyền app đang có trên máy — chỉ đọc, không bao giờ hỏi (màn làm việc hỏi lúc cần). Người dùng đổi quyền ở cài đặt của máy rồi quay
 * lại app thì đọc lại.
 */
export function useDevicePermissions(): DevicePermissions {
  const [camera, , readCamera] = useCameraPermissions()
  const [location, setLocation] = useState<boolean | null>(null)

  useEffect(() => {
    let stopped = false
    const readLocation = () =>
      Location.getForegroundPermissionsAsync().then(
        ({ granted }) => {
          if (!stopped) setLocation(granted)
        },
        // Máy không trả lời được thì giữ trạng thái cũ
        () => undefined,
      )
    void readLocation()
    const subscription = AppState.addEventListener('change', (status) => {
      if (!isForeground(status)) return
      void readCamera()
      void readLocation()
    })
    return () => {
      stopped = true
      subscription.remove()
    }
  }, [readCamera])

  return { camera: camera?.granted ?? null, location }
}
