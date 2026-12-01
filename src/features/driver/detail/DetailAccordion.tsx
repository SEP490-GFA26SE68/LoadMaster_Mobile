import { useState, type ReactNode } from 'react'
import { ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useTheme } from '@/theme/theme'
import { radius, space, type BadgeTone } from '@/theme/tokens'

interface DetailAccordionProps {
  readonly icon: LucideIcon
  readonly tone: BadgeTone
  readonly title: string
  /** Một dòng hiện lúc thẻ đang đóng. */
  readonly summary: string | undefined
  readonly children: ReactNode
}

/** Thẻ thu gọn của màn Chi tiết chuyến: bấm đầu thẻ để mở hoặc đóng. */
export function DetailAccordion({ icon: Icon, tone, title, summary, children }: DetailAccordionProps) {
  const { colors, badgeTones } = useTheme()
  const [open, setOpen] = useState(false)
  const accent = badgeTones[tone]

  return (
    <Card style={[styles.accentCard, { borderLeftColor: accent.fg }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((prev) => !prev)}
        style={({ pressed }) => [styles.accordionHeader, pressed && styles.accordionHeaderPressed]}>
        <View style={styles.accordionHeaderLeft}>
          <View style={[styles.iconBadge, { backgroundColor: accent.bg }]}>
            <Icon size={18} color={accent.fg} />
          </View>
          <View style={styles.accordionTitleCol}>
            <AppText variant="heading" style={styles.flexShrink}>
              {title}
            </AppText>
            {!open && summary !== undefined ? (
              <AppText variant="meta" color={accent.fg} numberOfLines={1}>
                {summary}
              </AppText>
            ) : null}
          </View>
        </View>
        <View style={styles.chevronWrap}>
          {open ? <ChevronUp size={20} color={accent.fg} /> : <ChevronDown size={20} color={colors.text2} />}
        </View>
      </Pressable>
      {open ? children : null}
    </Card>
  )
}

const styles = StyleSheet.create({
  accordionHeaderLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  chevronWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  flexShrink: {
    flexShrink: 1,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
    paddingVertical: space[1],
    borderRadius: radius.sm,
  },
  accordionHeaderPressed: {
    opacity: 0.75,
  },
  accordionTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  accentCard: {
    borderLeftWidth: 4,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
})
