import { useRouter } from 'expo-router'
import { ArrowRight } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'
import type { Role } from '@/types/user'

import { appLinksOf } from './app-links'
import type { AssistantLink } from './assistant-model'

/** Nút mở màn của app dưới một câu trả lời hay bản tin; liên kết app không có màn tương ứng thì bỏ, không còn cái nào thì không vẽ gì. */
export function AssistantLinks({ links, role }: { readonly links: readonly AssistantLink[]; readonly role: Role }) {
  const { colors } = useTheme()
  const t = useT()
  const router = useRouter()
  const shown = appLinksOf(links, role)
  if (shown.length === 0) return null
  return (
    <View style={styles.root}>
      <AppText variant="meta" color={colors.text3}>
        {t('assistant.ai.links')}
      </AppText>
      {shown.map((link) => (
        <Button key={JSON.stringify(link.href)} variant="secondary" trailingIcon={ArrowRight} onPress={() => router.push(link.href)}>
          {link.label}
        </Button>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({ root: { gap: space[2] } })
