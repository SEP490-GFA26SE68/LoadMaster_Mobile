import { SkyActions } from '@/components/SkyActions'
import { NotificationBell } from '@/features/bell/NotificationBell'

import { AssistantButton, type AssistantButtonProps } from './AssistantButton'

/** Mép phải dải trời của màn làm việc: trợ lý AI (khi người này dùng được) và chuông. */
export function WorkActions(props: AssistantButtonProps) {
  return (
    <SkyActions>
      <AssistantButton {...props} />
      <NotificationBell />
    </SkyActions>
  )
}
