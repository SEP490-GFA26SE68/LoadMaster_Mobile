import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'expo-router'
import { ArrowLeft, Send } from 'lucide-react-native'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { KeyboardAvoidingView, StyleSheet } from 'react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { ChoiceGroup } from '@/components/ChoiceGroup'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { TextField } from '@/components/TextField'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { AttachmentPicker } from './AttachmentPicker'
import { supportErrorText, TICKET_FORM_KINDS, ticketFormSchema, type TicketFormValues } from './support-form'
import { useCreateSupportTicket } from './useSupportQueries'

const EMPTY: TicketFormValues = { kind: 'TECHNICAL', title: '', description: '' }

/** Form gửi yêu cầu mới. Gửi xong thì trao đổi của yêu cầu thay chỗ form, nên Quay lại là về danh sách. */
export function SupportNewScreen() {
  const t = useT()
  const router = useRouter()
  const create = useCreateSupportTicket()
  const [images, setImages] = useState<readonly string[]>([])
  const { control, handleSubmit } = useForm<TicketFormValues>({ resolver: zodResolver(ticketFormSchema), defaultValues: EMPTY })
  const send = handleSubmit((values) =>
    create.mutate(
      { ...values, ...(images.length === 0 ? {} : { images }) },
      { onSuccess: (ticket) => router.replace({ pathname: '/support/[ticketId]', params: { ticketId: ticket.id, sent: '1' } }) },
    ),
  )
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen
        title={t('support.form.title')}
        leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={() => router.back()} />}
        scroll
        footer={
          <>
            {create.error === null ? null : <Banner tone="danger">{dataErrorMessage(create.error, t)}</Banner>}
            <Button write icon={Send} loading={create.isPending} onPress={() => void send()}>
              {t('support.form.send')}
            </Button>
          </>
        }>
        <Card>
          <Controller
            control={control}
            name="kind"
            render={({ field }) => (
              <ChoiceGroup
                label={t('support.form.kind')}
                columns={2}
                choices={TICKET_FORM_KINDS.map((kind) => ({ value: kind, label: t(`support.kinds.${kind}`) }))}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="title"
            render={({ field, fieldState }) => (
              <TextField
                label={t('support.form.subject')}
                placeholder={t('support.form.subjectPlaceholder')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={supportErrorText(t, fieldState.error?.message)}
              />
            )}
          />
          <Controller
            control={control}
            name="description"
            render={({ field, fieldState }) => (
              <TextField
                label={t('support.form.body')}
                placeholder={t('support.form.bodyPlaceholder')}
                multiline
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={supportErrorText(t, fieldState.error?.message)}
              />
            )}
          />
          <AttachmentPicker images={images} onChange={setImages} disabled={create.isPending} />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({ flex: { flex: 1 } })
