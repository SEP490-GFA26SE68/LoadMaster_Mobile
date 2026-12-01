import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { ApiError } from '@/data/http'
import { dataErrorMessage, useFormat, useT, type TFunction } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { OutboxItem } from './outbox-model'

type OutboxSheetProps = {
  open: boolean
  items: readonly OutboxItem[]
  onClose: () => void
  onRetry: (id: string) => void
  onDrop: (id: string) => void
}

/** Việc chờ gửi theo đúng thứ tự gửi. Chỉ việc máy chủ đã từ chối mới có nút: việc còn chờ thì app tự gửi. */
export function OutboxSheet({ open, items, onClose, onRetry, onDrop }: OutboxSheetProps) {
  const t = useT()
  const { colors } = useTheme()
  const refused = items.some(({ error }) => error !== undefined)
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('driverOffline.sheet.title')}
      description={t('driverOffline.sheet.description')}
      footer={
        <Button variant="secondary" style={{ flex: 1 }} onPress={onClose}>
          {t('driverOffline.sheet.close')}
        </Button>
      }
    >
      {refused ? <AppText color={colors.text2}>{t('driverOffline.sheet.held')}</AppText> : null}
      {items.length === 0 ? <AppText>{t('driverOffline.sheet.empty')}</AppText> : null}
      {items.map((item) => (
        <ItemRow key={item.id} item={item} onRetry={onRetry} onDrop={onDrop} />
      ))}
    </Sheet>
  )
}

function ItemRow({ item, onRetry, onDrop }: { item: OutboxItem; onRetry: (id: string) => void; onDrop: (id: string) => void }) {
  const t = useT()
  const format = useFormat()
  const { colors } = useTheme()
  const styles = useStyles()
  const [asking, setAsking] = useState(false)
  const { error } = item
  return (
    <View style={styles.row}>
      <AppText variant="label">{commandLabel(item, t)}</AppText>
      <AppText color={colors.text2}>
        {t('driverOffline.item.where', { number: item.stop.number, name: item.stopName, time: format.time(item.occurredAt) })}
      </AppText>
      {error === undefined ? (
        <AppText color={colors.text2}>{t('driverOffline.item.waiting')}</AppText>
      ) : (
        <>
          <AppText color={colors.danger}>{t('driverOffline.item.failed', { reason: dataErrorMessage(new ApiError(error.code, { params: error.params }), t) })}</AppText>
          {asking ? (
            <>
              <AppText accessibilityLiveRegion="polite">{t('driverOffline.item.dropAsk')}</AppText>
              <View style={styles.actions}>
                <Button variant="secondary" style={styles.action} onPress={() => setAsking(false)}>
                  {t('driverOffline.item.dropCancel')}
                </Button>
                <Button variant="danger" style={styles.action} onPress={() => onDrop(item.id)}>
                  {t('driverOffline.item.dropConfirm')}
                </Button>
              </View>
            </>
          ) : (
            <View style={styles.actions}>
              <Button variant="secondary" style={styles.action} onPress={() => onRetry(item.id)}>
                {t('driverOffline.item.retry')}
              </Button>
              <Button variant="secondary" style={styles.action} onPress={() => setAsking(true)}>
                {t('driverOffline.item.drop')}
              </Button>
            </View>
          )}
        </>
      )}
    </View>
  )
}

function commandLabel({ command, stop: { number } }: OutboxItem, t: TFunction): string {
  switch (command.kind) {
    case 'arrive':
      return t('driverOffline.commands.arrive', { number })
    case 'unload':
      return t('driverOffline.commands.unload', { label: command.label })
    case 'manual':
      return t('driverOffline.commands.manual', { label: command.label })
    case 'issue':
      return t('driverOffline.commands.issue', { label: command.label, kind: t(`common.deliveryIssueKinds.${command.issue}`) })
    case 'proof':
      return t('driverOffline.commands.proof')
    case 'complete':
      return t('driverOffline.commands.complete', { number })
  }
}

const useStyles = createStyles(({ colors }) => ({
  row: { gap: space[1], padding: space[3], borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, backgroundColor: colors.surface },
  actions: { flexDirection: 'row', gap: space[2], paddingTop: space[2] },
  action: { flex: 1 },
}))
