import { useRouter, type Href } from 'expo-router'
import { ChevronRight, LifeBuoy, LogOut, Settings, UserRound, type LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { Screen } from '@/components/Screen'
import { Sheet } from '@/components/Sheet'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'
import { initialsOf, type User } from '@/types/user'

import { useAuth, useCan } from './AuthProvider'
import { scopeNote } from './landing'

/** Màn Tài khoản: ai đang dùng máy, lối vào Thông tin cá nhân, Cài đặt và Yêu cầu hỗ trợ, đăng xuất (hỏi lại trước). */
export function AccountScreen() {
  const styles = useStyles()
  const t = useT()
  const { user } = useAuth()
  const can = useCan()
  const [leaving, setLeaving] = useState(false)

  if (user === null) return null

  const note = scopeNote(user.role)
  return (
    <Screen title={t('account.title')} scroll>
      <IdentityCard user={user} />
      {note === null ? null : <Banner tone="info">{t(`account.scope.${note}`)}</Banner>}
      <Card style={styles.entries}>
        <Entry icon={UserRound} label={t('account.personalInfo')} hint={t('account.profileHint')} href="/profile" />
        <View style={styles.line} />
        <Entry icon={Settings} label={t('settings.title')} hint={t('account.settingsHint')} href="/settings" />
        {can('support.create') ? (
          <>
            <View style={styles.line} />
            <Entry icon={LifeBuoy} label={t('support.mine.title')} hint={t('account.supportHint')} href="/support" />
          </>
        ) : null}
      </Card>
      <Button variant="secondary" icon={LogOut} onPress={() => setLeaving(true)}>
        {t('account.signOut')}
      </Button>
      <SignOutSheet open={leaving} onClose={() => setLeaving(false)} />
    </Screen>
  )
}

function IdentityCard({ user }: { readonly user: User }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const statusTone = user.status === 'active' ? 'success' : user.status === 'flagged' ? 'warning' : 'danger'
  return (
    <Card style={styles.identity}>
      <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <AppText variant="heading" color={colors.onPrimary}>
          {initialsOf(user.fullName)}
        </AppText>
      </View>
      <View style={styles.identityText}>
        <View>
          <AppText variant="heading">{user.fullName}</AppText>
          <AppText color={colors.text2}>{user.email}</AppText>
        </View>
        <View style={styles.chips}>
          <Chip tone="cyan" label={t(`roles.${user.role}`)} />
          <Chip tone={statusTone} label={t(`account.statusLabel.${user.status}`)} />
          {user.userType === undefined ? null : <Chip tone="azure" label={t(`account.userType.${user.userType === 'TRIAL' ? 'trial' : 'official'}`)} />}
        </View>
      </View>
    </Card>
  )
}

/** Một lối vào: tên trang và một dòng nói trang có gì. */
function Entry({ icon: Icon, label, hint, href }: { readonly icon: LucideIcon; readonly label: string; readonly hint: string; readonly href: Href }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const router = useRouter()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.entry, pressed && styles.pressed]}>
      <View style={styles.entryIcon}>
        <Icon color={colors.primary} size={24} strokeWidth={1.5} />
      </View>
      <View style={styles.entryText}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="meta" color={colors.text3}>
          {hint}
        </AppText>
      </View>
      <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
    </Pressable>
  )
}

/** Hỏi lại trước khi đăng xuất: tài xế, nhân viên kho dễ chạm nhầm, và đăng nhập lại ngoài đường là phải gõ mật khẩu. */
function SignOutSheet({ open, onClose }: { readonly open: boolean; readonly onClose: () => void }) {
  const styles = useStyles()
  const t = useT()
  const { signOut } = useAuth()
  const [pending, setPending] = useState(false)
  const confirm = () => {
    setPending(true)
    void signOut().finally(() => setPending(false))
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      busy={pending}
      title={t('account.signOutTitle')}
      description={t('account.signOutBody')}
      footer={
        <>
          <Button variant="secondary" style={styles.flex} disabled={pending} onPress={onClose}>
            {t('account.stay')}
          </Button>
          <Button style={styles.flex} loading={pending} onPress={confirm}>
            {t('account.signOut')}
          </Button>
        </>
      }
    />
  )
}

const useStyles = createStyles(({ colors }) => ({
  flex: { flex: 1 },
  identity: { flexDirection: 'row', alignItems: 'center' },
  identityText: { flex: 1, gap: space[2] },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryFill,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[1] },
  entries: { gap: 0, padding: 0, overflow: 'hidden' },
  line: { height: 1, backgroundColor: colors.lineSoft },
  entry: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: TOUCH, padding: space[4] },
  pressed: { backgroundColor: colors.surface },
  entryIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryBg },
  entryText: { flex: 1, gap: space[1] },
}))
