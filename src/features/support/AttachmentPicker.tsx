import { ImagePlus, Trash2 } from 'lucide-react-native'
import { useState, type Dispatch, type SetStateAction } from 'react'
import { Image, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { useT } from '@/lib/i18n'
import { MAX_SUPPORT_IMAGES } from '@/lib/mock-db'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { pickImages } from './pick-images'

type AttachmentPickerProps = {
  readonly images: readonly string[]
  readonly onChange: Dispatch<SetStateAction<readonly string[]>>
  /** Đang gửi: ảnh không đổi được nữa. */
  readonly disabled?: boolean
}

/** Ảnh đính kèm của form: chọn thêm từ thư viện tới đủ số, xoá từng ảnh. Ảnh đọc lỗi thì nói ra và giữ các ảnh đã chọn. */
export function AttachmentPicker({ images, onChange, disabled = false }: AttachmentPickerProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [reading, setReading] = useState(false)
  const [failed, setFailed] = useState(false)
  const left = MAX_SUPPORT_IMAGES - images.length

  // Dùng hàm cập nhật: người dùng xoá một ảnh trong lúc ảnh mới còn đang đọc thì không mất lần xoá đó
  const choose = () => {
    setFailed(false)
    setReading(true)
    void pickImages(left)
      .then((picked) => onChange((current) => [...current, ...picked].slice(0, MAX_SUPPORT_IMAGES)))
      .catch(() => setFailed(true))
      .finally(() => setReading(false))
  }

  return (
    <View style={styles.group}>
      <View style={styles.head}>
        <AppText variant="label" color={colors.text2}>
          {t('support.attachments.title')}
        </AppText>
        <AppText color={colors.text2} accessibilityLiveRegion="polite">
          {t('support.attachments.count', { count: images.length, max: MAX_SUPPORT_IMAGES })}
        </AppText>
      </View>
      {images.length === 0 ? null : (
        <View style={styles.row}>
          {images.map((uri, index) => (
            <View key={index} style={styles.tile}>
              <Image source={{ uri }} style={styles.image} resizeMode="cover" accessible={false} />
              <IconButton
                icon={Trash2}
                label={t('support.attachments.remove', { index: index + 1 })}
                disabled={disabled}
                onPress={() => onChange((current) => current.filter((_, at) => at !== index))}
              />
            </View>
          ))}
        </View>
      )}
      {failed ? <Banner tone="danger">{t('support.attachments.readFailed')}</Banner> : null}
      <Button variant="secondary" icon={ImagePlus} loading={reading} disabled={disabled || left <= 0} accessibilityHint={t('support.attachments.hint', { max: MAX_SUPPORT_IMAGES })} onPress={choose}>
        {t('support.attachments.choose')}
      </Button>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  group: { gap: space[2] },
  head: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space[2] },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  tile: { alignItems: 'center', gap: space[1] },
  image: { width: 88, height: 88, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
}))
