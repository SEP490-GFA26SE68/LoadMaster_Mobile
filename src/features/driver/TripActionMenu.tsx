import { useRouter } from 'expo-router'
import { CircleCheck, Ellipsis, Info, Navigation, Truck } from 'lucide-react-native'
import { useRef, useState } from 'react'
import { Dimensions, Modal, Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space, TOUCH } from '@/theme/tokens'

import type { DriverTripRow } from './driver-model'
import { myTripGroup } from './my-trips'
import { tripPath } from './trip-paths'
import { useDriverCapabilities, useStartDeliveryMutation } from './useDriverQueries'

/** Nút 3 chấm 48 (cộng vùng chạm quanh nút đủ 56) ở cạnh mã chuyến. */
const MENU_BUTTON = 48

/** Nút 3 chấm mở menu tùy chọn nhanh ở góc phải trên của thẻ */
export function TripActionMenu({
  trip,
  onOpenDetail,
  start,
}: {
  readonly trip: DriverTripRow
  readonly onOpenDetail: () => void
  readonly start: ReturnType<typeof useStartDeliveryMutation>
}) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const router = useRouter()
  const buttonRef = useRef<View>(null)
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ top: number; right: number }>({ top: 50, right: 16 })
  const preparing = myTripGroup(trip) === 'preparing'
  const departs = useDriverCapabilities().departFromList && trip.status === 'LOADING'

  function handleOpenMenu() {
    buttonRef.current?.measureInWindow?.((x, y, width, height) => {
      if (typeof y === 'number' && typeof height === 'number') {
        const win = Dimensions.get('window')
        const rawTop = y + height + 4
        const top = Math.min(Math.max(12, win.height - 200), Math.max(12, rawTop))
        const right = Math.max(12, win.width - (x + width))
        setCoords({ top, right })
      }
    })
    setOpen(true)
  }

  function handleDepart() {
    if (preparing || start.isPending) return
    setOpen(false)
    start.mutate(undefined, {
      onSuccess: () => router.push(tripPath(trip.id)),
    })
  }

  function handleResume() {
    setOpen(false)
    router.push(tripPath(trip.id))
  }

  return (
    <View style={styles.menuAnchor} ref={buttonRef}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('driver.myTrips.actionsMenu')}
        onPress={handleOpenMenu}
        style={({ pressed }) => [styles.menuIconBtn, pressed && styles.menuIconBtnPressed]}
        hitSlop={(TOUCH - MENU_BUTTON) / 2}>
        <Ellipsis color={colors.text2} size={20} />
      </Pressable>
      {open ? (
        <Modal transparent animationType="none" visible={open} onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)}>
            <View style={[styles.dropdownMenu, { top: coords.top, right: coords.right }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('driver.myTrips.viewDetail')}
                style={({ pressed }) => [styles.dropdownItem, pressed && styles.dropdownItemPressed]}
                onPress={() => {
                  setOpen(false)
                  onOpenDetail()
                }}>
                <Info size={18} color={colors.primary} />
                <AppText variant="label">{t('driver.myTrips.viewDetail')}</AppText>
              </Pressable>

              {departs ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('driver.myTrips.openLabel', { action: t('driver.start'), tripId: trip.code })}
                  accessibilityHint={preparing ? t('driver.myTrips.departNote') : undefined}
                  accessibilityState={{ disabled: preparing || start.isPending }}
                  disabled={preparing || start.isPending}
                  style={({ pressed }) => [
                    styles.dropdownItem,
                    preparing && styles.dropdownItemDisabled,
                    pressed && !preparing && styles.dropdownItemPressed,
                  ]}
                  onPress={handleDepart}>
                  <Navigation size={18} color={preparing ? colors.textDisabled : colors.success} />
                  <View style={styles.dropdownTextCol}>
                    <AppText variant="label" color={preparing ? colors.textDisabled : colors.text}>
                      {t('driver.start')}
                    </AppText>
                    {preparing ? (
                      <AppText variant="meta" color={colors.text3}>
                        {t('driver.myTrips.departNote')}
                      </AppText>
                    ) : null}
                  </View>
                </Pressable>
              ) : null}

              {trip.status === 'IN_TRANSIT' ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('driver.myTrips.resume')}
                  style={({ pressed }) => [styles.dropdownItem, pressed && styles.dropdownItemPressed]}
                  onPress={handleResume}>
                  <Truck size={18} color={colors.primary} />
                  <AppText variant="label">{t('driver.myTrips.resume')}</AppText>
                </Pressable>
              ) : null}

              {trip.status === 'DELIVERED' ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('driver.myTrips.viewSummary')}
                  style={({ pressed }) => [styles.dropdownItem, pressed && styles.dropdownItemPressed]}
                  onPress={handleResume}>
                  <CircleCheck size={18} color={colors.primary} />
                  <AppText variant="label">{t('driver.myTrips.viewSummary')}</AppText>
                </Pressable>
              ) : null}

              {preparing && !departs ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('driver.myTrips.preview')}
                  style={({ pressed }) => [styles.dropdownItem, pressed && styles.dropdownItemPressed]}
                  onPress={handleResume}>
                  <Info size={18} color={colors.primary} />
                  <AppText variant="label">{t('driver.myTrips.preview')}</AppText>
                </Pressable>
              ) : null}
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  menuAnchor: {
    marginLeft: space[2],
  },
  menuIconBtn: {
    width: MENU_BUTTON,
    height: MENU_BUTTON,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuIconBtnPressed: {
    backgroundColor: colors.lineSoft,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  dropdownMenu: {
    position: 'absolute',
    minWidth: 220,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space[2],
    gap: space[1],
    ...shadow.card,
    elevation: 8,
  },
  dropdownItem: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.sm,
  },
  dropdownItemPressed: {
    backgroundColor: colors.surface,
  },
  dropdownItemDisabled: {
    opacity: 0.5,
  },
  dropdownTextCol: {
    flex: 1,
  },
}))
