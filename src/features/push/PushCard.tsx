import { useState } from 'react'
import { Linking } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { SwitchRow } from '@/components/SwitchRow'
import { useLocale, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { disablePush, enablePush, usePushPreference, type PushOutcome } from './push-session'
import { usePushEnabledQuery } from './usePush'

/** Thông báo đẩy của máy này (Cài đặt): nơi duy nhất hỏi quyền thông báo. Máy chủ không gửi thì không có thẻ. */
export function PushCard() {
  return usePushEnabledQuery().data === true ? <PushToggle /> : null
}

function PushToggle() {
  const { colors } = useTheme()
  const t = useT()
  const { locale } = useLocale()
  const preference = usePushPreference()
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<PushOutcome>('ok')

  const handleChange = async (on: boolean) => {
    setBusy(true)
    setOutcome('ok')
    if (on) setOutcome(await enablePush(locale))
    else await disablePush()
    setBusy(false)
  }

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('settings.push.title')}
      </AppText>
      <SwitchRow
        label={t('settings.push.toggle')}
        value={preference === 'on'}
        onChange={(on) => void handleChange(on)}
        disabled={busy || preference === null}
      />
      <AppText color={colors.text2}>{t('settings.push.note')}</AppText>
      {outcome === 'ok' ? null : (
        <AppText color={colors.danger} accessibilityLiveRegion="polite">
          {t(`settings.push.${outcome}`)}
        </AppText>
      )}
      {outcome === 'denied' ? (
        <Button variant="secondary" onPress={() => void Linking.openSettings()}>
          {t('settings.permissions.openSettings')}
        </Button>
      ) : null}
    </Card>
  )
}
