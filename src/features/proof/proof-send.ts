import type { ApiClient } from '@/data/http'
import { withStatusCode } from '@/lib/office-backend'

import { proofForm, type ProofDraft } from './proof-model'

// POST /api/driver/stops/{id}/proof — gửi ngay khi bấm Lưu, hoặc từ hàng chờ khi có mạng lại
export function sendProof(client: ApiClient, stopRef: string, draft: ProofDraft, headers?: Readonly<Record<string, string>>): Promise<unknown> {
  const path = `/api/driver/stops/${encodeURIComponent(stopRef)}/proof`
  return withStatusCode(client.postForm(path, proofForm(draft), headers && { headers }), { 413: 'DELIVERY_PROOF_FILE_TOO_LARGE' })
}
