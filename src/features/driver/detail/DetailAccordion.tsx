import { ChevronDown, ChevronUp } from 'lucide-react-native'
import { useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

interface DetailAccordionProps {
  readonly title: string
  /** Một dòng hiện lúc thẻ đang đóng: chữ, hoặc một `AppText` đã dựng sẵn (khi cần mã viết mono). */
  readonly summary: ReactNode
  readonly children: ReactNode
}

/**
 * Thẻ thu gọn của màn Chi tiết chuyến: bấm đầu thẻ (cao 56, nền đổi nhẹ khi nhấn) để mở hoặc đóng. Thẻ nào cũng như nhau — không dải màu, không
 * icon trong ô màu; nội dung mở ra nằm dưới một đường kẻ mảnh.
 */
export function DetailAccordion({ title, summary, children }: DetailAccordionProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const [open, setOpen] = useState(false)
  const Chevron = open ? ChevronUp : ChevronDown

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((prev) => !prev)}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}>
        <View style={styles.titleCol}>
          <AppText variant="heading">{title}</AppText>
          {open || summary === undefined ? null : typeof summary === 'string' ? (
            <AppText color={colors.text2} numberOfLines={1}>
              {summary}
            </AppText>
          ) : (
            summary
          )}
        </View>
        <Chevron size={20} color={colors.text2} strokeWidth={1.5} />
      </Pressable>
      {open ? <View style={styles.body}>{children}</View> : null}
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  // Vùng nhấn tràn ra lề trong của thẻ một chút để nền khi nhấn không dính sát chữ
  header: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    marginHorizontal: -space[2],
    marginVertical: -space[2],
    paddingHorizontal: space[2],
    paddingVertical: space[2],
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: colors.surface },
  titleCol: { flex: 1, minWidth: 0, gap: 2 },
  body: { paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
}))
