import { useState } from 'react'

import { dataErrorMessage, useT } from '@/lib/i18n'

/** Lưu từ một tờ nhập: xong thì chạy `done`, bị từ chối thì giữ câu lỗi để tờ hiện. */
export function useSheetSave() {
  const t = useT()
  const [failure, setFailure] = useState<string | null>(null)

  async function save(write: () => Promise<unknown>, done: () => void) {
    setFailure(null)
    try {
      await write()
    } catch (error) {
      setFailure(dataErrorMessage(error, t))
      return
    }
    done()
  }

  return { failure, save }
}
