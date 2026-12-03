import { useState } from 'react'
import { ChevronDown, ChevronUp, Package } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

import type { DriverTripDetailStop } from '../driver-model'
import { PackageRow } from './PackageRow'

/** Số kiện hiện trước khi bấm xem thêm. */
const INITIAL_PACKAGES = 3

/** Kiện phải giao ở điểm: một dòng bấm được (đóng sẵn), mở ra là các dòng kiện ngăn bằng đường mảnh, vài kiện đầu rồi xem tiếp. */
export function StopPackages({ packages }: { readonly packages: DriverTripDetailStop['packages'] }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? packages : packages.slice(0, INITIAL_PACKAGES)
  const Chevron = open ? ChevronUp : ChevronDown
  const More = expanded ? ChevronUp : ChevronDown

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((prev) => !prev)}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
        <Package size={18} color={colors.text3} strokeWidth={1.5} />
        <AppText variant="label" style={styles.flex}>
          {t('driver.detail.packagesInStop', { count: packages.length })}
        </AppText>
        <Chevron size={20} color={colors.text2} strokeWidth={1.5} />
      </Pressable>
      {open ? (
        <View>
          {visible.map((pkg) => (
            <PackageRow key={pkg.id} pkg={pkg} />
          ))}
          {packages.length > INITIAL_PACKAGES ? (
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.more, pressed && styles.pressed]}
              onPress={() => setExpanded((prev) => !prev)}>
              <AppText variant="label" color={colors.primary}>
                {expanded
                  ? t('driver.detail.collapsePackages')
                  : t('driver.detail.viewMorePackages', { count: packages.length - INITIAL_PACKAGES })}
              </AppText>
              <More size={18} color={colors.primary} strokeWidth={1.5} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  section: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  toggle: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    marginHorizontal: -space[2],
    paddingHorizontal: space[2],
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: colors.surface },
  flex: { flex: 1, minWidth: 0 },
  more: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
}))
