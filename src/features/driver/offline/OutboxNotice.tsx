import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight, CloudUpload, TriangleAlert } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { CONTENT_MAX_WIDTH, radius, space, TOUCH } from '@/theme/tokens'

import { driverKeys } from '../useDriverQueries'
import { OutboxSheet } from './OutboxSheet'
import { offlineSource, useOutbox } from './useOutbox'

/** Dải "n việc chờ gửi", đỏ khi máy chủ đã từ chối việc nào; bấm mở danh sách. Không có việc nào thì không vẽ gì. */
export function OutboxNotice() {
  const t = useT()
  const { colors } = useTheme()
  const styles = useStyles()
  const client = useQueryClient()
  const items = useOutbox()
  const [open, setOpen] = useState(false)
  const failed = items.filter(({ error }) => error !== undefined).length

  // Việc bị từ chối không còn tính vào màn: gửi lại hay bỏ thì màn dựng lại từ điều máy chủ biết
  function change(write: 'retry' | 'drop', id: string) {
    offlineSource()?.[write](id)
    void client.invalidateQueries({ queryKey: driverKeys.all })
  }

  if (items.length === 0 && !open) return null
  const Icon = failed > 0 ? TriangleAlert : CloudUpload
  const color = failed > 0 ? colors.danger : colors.text2
  const text = failed > 0 ? t('driverOffline.notice.failed', { count: failed }) : t('driverOffline.notice.waiting', { count: items.length })
  return (
    <View style={styles.frame}>
      <Pressable
        style={styles.notice}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${text}. ${t('driverOffline.notice.open')}`}
        accessibilityLiveRegion="polite"
      >
        <Icon color={color} size={20} strokeWidth={1.5} />
        <AppText color={color} style={styles.text}>
          {text}
        </AppText>
        <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
      </Pressable>
      <OutboxSheet open={open} items={items} onClose={() => setOpen(false)} onRetry={(id) => change('retry', id)} onDrop={(id) => change('drop', id)} />
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  frame: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space[4], paddingTop: space[3] },
  notice: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  text: { flex: 1 },
}))
