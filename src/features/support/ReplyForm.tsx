import { zodResolver } from '@hookform/resolvers/zod'
import { Send } from 'lucide-react-native'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { TextField } from '@/components/TextField'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { AttachmentPicker } from './AttachmentPicker'
import { replyFormSchema, supportErrorText, type ReplyFormValues } from './support-form'
import { useReplyToSupportTicket } from './useSupportQueries'

const EMPTY: ReplyFormValues = { text: '' }

/** Ô trả lời cuối trao đổi. Gửi được thì ô và ảnh trống lại; bị từ chối thì giữ nguyên để gửi lại. */
export function ReplyForm({ ticketId }: { readonly ticketId: string }) {
  const t = useT()
  const reply = useReplyToSupportTicket(ticketId)
  const [images, setImages] = useState<readonly string[]>([])
  const { control, handleSubmit, reset } = useForm<ReplyFormValues>({ resolver: zodResolver(replyFormSchema), defaultValues: EMPTY })
  const send = handleSubmit(({ text }) =>
    reply.mutate(
      { text, images },
      {
        onSuccess: () => {
          reset(EMPTY)
          setImages([])
        },
      },
    ),
  )
  return (
    <Card>
      <Controller
        control={control}
        name="text"
        render={({ field, fieldState }) => (
          <TextField
            label={t('support.thread.reply')}
            placeholder={t('support.thread.replyPlaceholder')}
            multiline
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={supportErrorText(t, fieldState.error?.message)}
          />
        )}
      />
      <AttachmentPicker images={images} onChange={setImages} disabled={reply.isPending} />
      {reply.error === null ? null : <Banner tone="danger">{dataErrorMessage(reply.error, t)}</Banner>}
      <Button write icon={Send} loading={reply.isPending} onPress={() => void send()}>
        {t('support.thread.send')}
      </Button>
    </Card>
  )
}
