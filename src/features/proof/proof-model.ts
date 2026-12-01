import { bytesOfDataUrl, mimeOfDataUrl } from './data-url'

/*
 * Bằng chứng giao hàng của một điểm: tối đa ba ảnh, một chữ ký, tên người nhận. Ảnh và chữ ký ở trong app là data URL, như ảnh đính kèm
 * của yêu cầu hỗ trợ. Giới hạn theo máy chủ — sửa thì sửa cả hai phía; mỗi ảnh đã thu về 1.280 px (`@/lib/pick-images`)
 * nên dưới trần 1 MB của máy chủ.
 */

export const MAX_PROOF_PHOTOS = 3
export const RECIPIENT_NAME_MAX = 120

export type ProofDraft = {
  readonly photos: readonly string[]
  readonly signature: string | null
  readonly recipientName: string
}

export const EMPTY_DRAFT: ProofDraft = { photos: [], signature: null, recipientName: '' }

/** Bằng chứng đã lưu: ảnh và chữ ký chỉ có mã, tải riêng khi cần vẽ. */
export type TripProof = {
  readonly stopRef: string
  readonly stopNumber: number
  readonly stopName: string
  readonly recipientName?: string
  readonly capturedBy?: string
  readonly capturedAt: string
  readonly photoIds: readonly string[]
  readonly signatureId: string | null
}

/** Phải có ảnh hoặc chữ ký; riêng tên người nhận không phải bằng chứng. */
export const canSaveProof = ({ photos, signature }: ProofDraft): boolean => photos.length > 0 || signature !== null

/** Phần tệp của multipart: `fetch` của Expo đọc `bytes()`, `name`, `type`. */
export type ProofFilePart = { readonly name: string; readonly type: string; readonly bytes: () => Promise<Uint8Array> }
export type ProofPart = readonly [name: string, value: string | ProofFilePart]

const EXTENSIONS: Readonly<Record<string, string>> = { 'image/jpeg': 'jpg', 'image/png': 'png' }

function filePart(stem: string, dataUrl: string): ProofFilePart {
  const type = mimeOfDataUrl(dataUrl)
  return { name: `${stem}.${EXTENSIONS[type] ?? 'bin'}`, type, bytes: async () => bytesOfDataUrl(dataUrl) }
}

/** Các phần gửi máy chủ theo thứ tự: ảnh, chữ ký, tên người nhận; phần nào không có thì bỏ. */
export function proofParts({ photos, signature, recipientName }: ProofDraft): ProofPart[] {
  const name = recipientName.trim()
  return [
    ...photos.map((photo, index): ProofPart => ['photos', filePart(`photo-${index + 1}`, photo)]),
    ...(signature === null ? [] : [['signature', filePart('signature', signature)] as const]),
    ...(name === '' ? [] : [['recipientName', name] as const]),
  ]
}

/** FormData của Expo nhận cả object có `bytes()`; kiểu của trình duyệt chỉ biết chuỗi và Blob. */
export function proofForm(draft: ProofDraft): FormData {
  const form = new FormData()
  for (const [name, value] of proofParts(draft)) form.append(name, value as unknown as Blob)
  return form
}
