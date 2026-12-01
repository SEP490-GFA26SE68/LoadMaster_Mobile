import { Camera, ImagePlus } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { RemovableImages } from '@/components/RemovableImages'
import { useT } from '@/lib/i18n'
import { pickImages, takePhoto } from '@/lib/pick-images'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { MAX_PROOF_PHOTOS } from './proof-model'

type Photos = readonly string[]

type ProofPhotosProps = {
  readonly photos: Photos
  /** Nhận hàm cập nhật: xoá một ảnh trong lúc ảnh khác còn đang đọc thì không mất lần xoá đó. */
  readonly onChange: (update: (current: Photos) => Photos) => void
  readonly disabled: boolean
}

/** Ảnh giao hàng: chụp bằng camera của máy hoặc chọn từ thư viện, xoá từng ảnh. Chưa cho dùng camera thì nói rõ, thư viện vẫn dùng được. */
export function ProofPhotos({ photos, onChange, disabled }: ProofPhotosProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [reading, setReading] = useState<'camera' | 'library' | null>(null)
  const [problem, setProblem] = useState<'denied' | 'failed' | null>(null)
  const left = MAX_PROOF_PHOTOS - photos.length
  const blocked = disabled || left <= 0 || reading !== null

  const read = (source: 'camera' | 'library', run: () => Promise<Photos | 'denied'>) => {
    setProblem(null)
    setReading(source)
    void run()
      .then((added) => {
        if (added === 'denied') setProblem('denied')
        else onChange((current) => [...current, ...added].slice(0, MAX_PROOF_PHOTOS))
      })
      .catch(() => setProblem('failed'))
      .finally(() => setReading(null))
  }
  const take = async (): Promise<Photos | 'denied'> => {
    const taken = await takePhoto()
    return taken.kind === 'denied' ? 'denied' : taken.kind === 'photo' ? [taken.dataUrl] : []
  }

  return (
    <View style={styles.group}>
      <View style={styles.head}>
        <AppText variant="label" color={colors.text2}>
          {t('proof.photos.title')}
        </AppText>
        <AppText color={colors.text2} accessibilityLiveRegion="polite">
          {t('proof.photos.count', { count: photos.length, max: MAX_PROOF_PHOTOS })}
        </AppText>
      </View>
      <RemovableImages
        images={photos}
        removeLabel={(index) => t('proof.photos.remove', { index })}
        disabled={disabled}
        onRemove={(at) => onChange((current) => current.filter((_, index) => index !== at))}
      />
      {problem === null ? null : (
        <View accessibilityRole="alert">
          <Banner tone={problem === 'denied' ? 'warning' : 'danger'}>{t(problem === 'denied' ? 'proof.photos.denied' : 'proof.photos.failed')}</Banner>
        </View>
      )}
      <Button variant="secondary" icon={Camera} loading={reading === 'camera'} disabled={blocked} onPress={() => read('camera', take)}>
        {t('proof.photos.take')}
      </Button>
      <Button variant="secondary" icon={ImagePlus} loading={reading === 'library'} disabled={blocked} onPress={() => read('library', () => pickImages(left))}>
        {t('proof.photos.choose')}
      </Button>
    </View>
  )
}

const useStyles = createStyles(() => ({
  group: { gap: space[2] },
  head: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space[2] },
}))
