import { LocateFixed, Volume2, VolumeX } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

export type RouteMapHud = {
  readonly next: string
  readonly then?: string
  readonly remaining?: string
  readonly speed?: string
  readonly voiceMuted?: boolean
  readonly onToggleVoice?: () => void
}

export function NavHud({ hud }: { readonly hud: RouteMapHud }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  return (
    <View style={styles.hud}>
      <View style={styles.hudCard}>
        <View style={styles.hudRow}>
          <AppText variant="title" color={colors.onPrimary} style={styles.hudNext}>
            {hud.next}
          </AppText>
          {hud.onToggleVoice ? (
            <IconButton
              icon={hud.voiceMuted ? VolumeX : Volume2}
              tone="sky"
              label={hud.voiceMuted ? t('driver.guidance.unmute') : t('driver.guidance.mute')}
              onPress={hud.onToggleVoice}
            />
          ) : null}
        </View>
        {hud.then === undefined ? null : (
          <AppText variant="label" color={colors.onPrimary}>
            {hud.then}
          </AppText>
        )}
        {hud.remaining === undefined ? null : (
          <AppText variant="label" color={colors.onPrimary}>
            {hud.remaining}
          </AppText>
        )}
      </View>
    </View>
  )
}

export function NavFooter({ hud, detached, onRecenter }: { readonly hud?: RouteMapHud; readonly detached: boolean; readonly onRecenter: () => void }) {
  const styles = useStyles()
  const t = useT()
  if (hud?.speed === undefined && !detached) return null
  return (
    <View style={styles.navFooter}>
      {hud?.speed !== undefined ? (
        <View style={styles.speedChip}>
          <AppText variant="title">{hud.speed}</AppText>
        </View>
      ) : (
        <View />
      )}
      {detached ? (
        <Button icon={LocateFixed} variant="secondary" onPress={onRecenter}>
          {t('driver.guidance.recenter')}
        </Button>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  hud: { paddingHorizontal: space[2], paddingTop: space[2], paddingBottom: space[2] },
  hudCard: {
    gap: space[1],
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    borderRadius: radius.lg,
    backgroundColor: colors.primaryFill,
    borderWidth: 1,
    borderColor: colors.primaryFillBorder,
  },
  hudRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  hudNext: { flex: 1 },
  navFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
    paddingHorizontal: space[2],
    paddingTop: space[2],
    paddingBottom: space[2],
  },
  speedChip: {
    minWidth: 72,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
}))
