import { ChevronDown, ChevronUp } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

import type { ShippingCustomer } from './customers-model'
import { RequirementProgress } from './RequirementProgress'

type ShippingCustomerCardProps = {
  customer: ShippingCustomer
  expanded: boolean
  onToggle: () => void
}

/** Một khách gửi hàng: cả dòng tên là nút mở / đóng các yêu cầu giao của khách. */
export function ShippingCustomerCard({ customer, expanded, onToggle }: ShippingCustomerCardProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const name = customer.name ?? t('warehouseCustomers.unknownCustomer')
  const count = t('warehouseCustomers.requirementCount', { count: customer.requirements.length })
  const Icon = expanded ? ChevronUp : ChevronDown

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${count}`}
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
        <View style={styles.name}>
          <AppText variant="heading">{name}</AppText>
          <AppText color={colors.text2}>{count}</AppText>
        </View>
        <Icon color={colors.text3} size={24} strokeWidth={1.5} />
      </Pressable>
      {expanded ? customer.requirements.map((requirement) => <RequirementProgress key={requirement.id} requirement={requirement} />) : null}
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  toggle: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space[3], borderRadius: radius.md },
  pressed: { backgroundColor: colors.surface },
  name: { flex: 1, gap: space[1] },
}))
