import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'
import type { Role } from '@/types/user'

import { AssistantLinks } from './AssistantLinks'
import type { Briefing } from './assistant-model'

/** Bản tin "Tóm tắt hôm nay": một ý là một đoạn, nhiều ý là gạch đầu dòng, giờ máy chủ đếm số, rồi nút mở màn liên quan. */
export function AssistantBriefing({ briefing, role }: { readonly briefing: Briefing; readonly role: Role }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const bulleted = briefing.bullets.length > 1
  return (
    <View style={styles.root}>
      <View style={styles.list}>
        {briefing.bullets.map((bullet, index) =>
          bulleted ? (
            <View key={index} style={styles.item}>
              <AppText color={colors.text2}>•</AppText>
              <AppText style={styles.itemText}>{bullet}</AppText>
            </View>
          ) : (
            <AppText key={index}>{bullet}</AppText>
          ),
        )}
      </View>
      <AppText variant="meta" color={colors.text3}>
        {t('assistant.briefing.generatedAt', { time: format.time(briefing.generatedAt) })}
      </AppText>
      <AssistantLinks links={briefing.links} role={role} />
    </View>
  )
}

const styles = StyleSheet.create({
  root: { gap: space[3] },
  list: { gap: space[1] },
  item: { flexDirection: 'row', gap: space[2] },
  itemText: { flex: 1 },
})
