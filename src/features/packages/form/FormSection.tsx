import type { ReactNode } from 'react'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'

/** Một phần của form: thẻ trắng có tiêu đề. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </Card>
  )
}
