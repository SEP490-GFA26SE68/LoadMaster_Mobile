import { useState } from 'react'
import { ChevronDown, ChevronUp, Package } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { DriverTripDetailStop } from '../driver-model'
import { PackageRow } from './PackageRow'

/** Số kiện hiện trước khi bấm xem thêm. */
const INITIAL_PACKAGES = 3

/** Kiện phải giao ở điểm: đóng sẵn, mở ra thấy vài kiện đầu rồi xem tiếp. */
export function StopPackages({ packages }: { readonly packages: DriverTripDetailStop['packages'] }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? packages : packages.slice(0, INITIAL_PACKAGES)

  return (
    <View style={styles.packagesSection}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((prev) => !prev)}
        style={({ pressed }) => [styles.packagesDropdownHeader, pressed && styles.accordionHeaderPressed]}>
        <View style={styles.packagesHead}>
          <Package size={16} color={badgeTones.cyan.fg} style={styles.noShrink} />
          <AppText variant="label" color={badgeTones.cyan.fg} style={styles.flexShrink}>
            {t('driver.detail.packagesInStop', { count: packages.length })}
          </AppText>
        </View>
        <View style={styles.chevronWrap}>
          {open ? <ChevronUp size={18} color={badgeTones.cyan.fg} /> : <ChevronDown size={18} color={badgeTones.cyan.fg} />}
        </View>
      </Pressable>
      {open ? (
        <>
          {visible.map((pkg) => (
            <PackageRow key={pkg.id} pkg={pkg} />
          ))}
          {packages.length > INITIAL_PACKAGES ? (
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.expandButton, pressed && styles.expandButtonPressed]}
              onPress={() => setExpanded((prev) => !prev)}>
              <AppText variant="label" color={colors.primary}>
                {expanded
                  ? t('driver.detail.collapsePackages')
                  : t('driver.detail.viewMorePackages', {
                      count: packages.length - INITIAL_PACKAGES,
                    })}
              </AppText>
              {expanded ? (
                <ChevronUp size={16} color={colors.primary} />
              ) : (
                <ChevronDown size={16} color={colors.primary} />
              )}
            </Pressable>
          ) : null}
        </>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(({ colors, badgeTones }) => ({
  chevronWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  noShrink: {
    flexShrink: 0,
  },
  flexShrink: {
    flexShrink: 1,
  },
  packagesSection: {
    paddingTop: space[2],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    gap: space[2],
  },
  packagesHead: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
    paddingVertical: space[2],
    marginTop: space[1],
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  expandButtonPressed: {
    backgroundColor: colors.lineSoft,
  },
  accordionHeaderPressed: {
    opacity: 0.75,
  },
  packagesDropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
    paddingVertical: space[2],
    paddingHorizontal: space[3],
    borderRadius: radius.md,
    backgroundColor: badgeTones.cyan.bg,
    borderWidth: 1,
    borderColor: badgeTones.cyan.border,
  },
}))
