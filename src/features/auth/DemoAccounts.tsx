import { ChevronRight } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { ROLE_ICON } from '@/components/RoleBadge'
import { useT } from '@/lib/i18n'
import { QUICK_LOGIN_ACCOUNTS, SEED_COMPANIES, SEED_PASSWORD, type DemoAccount } from '@/lib/mock-db'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space, TOUCH } from '@/theme/tokens'

type Group = { readonly key: string; readonly name: string | null; readonly accounts: readonly DemoAccount[] }

/** Nhóm tài khoản dùng thử: nền tảng trước, rồi từng công ty theo thứ tự trong dữ liệu mẫu. */
function groups(): Group[] {
  const platform = QUICK_LOGIN_ACCOUNTS.filter((account) => account.companyId === undefined)
  const companies = SEED_COMPANIES.map((company) => ({
    key: company.id,
    name: company.name,
    accounts: QUICK_LOGIN_ACCOUNTS.filter((account) => account.companyId === company.id),
  }))
  return [{ key: 'platform', name: null, accounts: platform }, ...companies].filter((group) => group.accounts.length > 0)
}

/**
 * Danh sách tài khoản của dữ liệu mẫu (mockup `AppDangNhap`): một thẻ viền liền, tiêu đề và mật khẩu mẫu (mono), rồi từng nhóm — tên nhóm
 * viết thường — và mỗi tài khoản một dòng 56: icon vai trò nhỏ (không ô màu), tên vai trò, email mono bên dưới, mũi tên; các dòng ngăn
 * bằng đường mảnh. Chạm một dòng để điền form.
 */
export function DemoAccounts({ onPick }: { onPick: (email: string, password: string) => void }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()

  return (
    <View style={styles.box}>
      <View style={styles.header}>
        <AppText variant="heading" accessibilityRole="header" style={styles.title}>
          {t('auth.demo.title')}
        </AppText>
        <AppText font="mono" color={colors.text2} style={styles.password}>
          {t('auth.demo.password', { password: SEED_PASSWORD })}
        </AppText>
      </View>

      <AppText color={colors.text2}>{t('auth.demo.hint')}</AppText>

      {groups().map((group) => (
        <View key={group.key} style={styles.group}>
          <AppText variant="label" color={colors.text3}>
            {group.name ?? t('auth.demo.platform')}
          </AppText>

          <View>
            {group.accounts.map((account) => {
              const Icon = ROLE_ICON[account.role]
              return (
                <Pressable
                  key={account.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${t(`roles.${account.role}`)}, ${account.email}`}
                  onPress={() => onPick(account.email, SEED_PASSWORD)}
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
                  <Icon size={20} color={colors.text2} strokeWidth={1.5} />
                  <View style={styles.account}>
                    <AppText variant="label">{t(`roles.${account.role}`)}</AppText>
                    <AppText font="mono" color={colors.text2} numberOfLines={1}>
                      {account.email}
                    </AppText>
                  </View>
                  <ChevronRight size={20} color={colors.text3} strokeWidth={1.5} />
                </Pressable>
              )
            })}
          </View>
        </View>
      ))}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  box: {
    gap: space[3],
    padding: space[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    ...shadow.card,
  },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: space[3], rowGap: space[1] },
  title: { flexShrink: 1 },
  password: { fontVariant: ['tabular-nums'] },
  group: { gap: space[1] },
  row: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[2],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  rowPressed: { backgroundColor: colors.surface },
  account: { flex: 1, minWidth: 0, gap: 2 },
}))
