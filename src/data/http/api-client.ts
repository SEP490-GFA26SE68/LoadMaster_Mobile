import { ApiError, codeOfStatus, isApiError } from './api-error'

/**
 * Nơi duy nhất của app gọi `fetch` tới backend LoadMaster (dùng chung với bản web). Mỗi lượt gọi: gắn token của phiên, giới hạn thời
 * gian, mở phong bì `{ success, code, message, data, errors }` của backend, và đổi mọi thất bại thành `ApiError` có mã.
 * Adapter `http` của các `-api.ts` dùng client này qua `api()` ở `./index.ts`; không nơi nào khác gọi `fetch`.
 */
export type ApiClientOptions = {
  readonly baseUrl: string
  /** Token truy cập của phiên hiện tại; `null` khi chưa đăng nhập. */
  readonly accessToken: () => Promise<string | null>
  /** Backend trả 401 cho token `rejected`: token mới để gọi lại đúng một lần. Vắng thì 401 là phiên đã hết ngay. */
  readonly renewAccessToken?: (rejected: string) => Promise<string | null>
  /** Backend trả 401: phiên đã hết — nơi giữ phiên đăng xuất người dùng. */
  readonly onUnauthenticated?: () => void
  /** Backend trả 403 vì tài khoản bị khoá (`ACCOUNT_LOCK_CODES`): nơi giữ phiên đọc lại hồ sơ để app hiện màn khoá. */
  readonly onAccountLocked?: (code: string) => void
  readonly fetch?: typeof fetch
  readonly timeoutMs?: number
}

export type QueryValue = string | number | boolean | null | undefined

export type RequestOptions = {
  readonly query?: Readonly<Record<string, QueryValue>>
  readonly body?: unknown
  /** Header riêng của lượt gọi (`Idempotency-Key` của lệnh ghi gửi lại được). Không đè được `Accept`, `Content-Type`, `Authorization`. */
  readonly headers?: Readonly<Record<string, string>>
  /** Giới hạn thời gian riêng của lượt gọi (trợ lý AI trả lời lâu hơn mức chung); vắng thì dùng giới hạn của client. */
  readonly timeoutMs?: number
}

/** `accept`: loại tệp xin máy chủ (mặc định PDF); lỗi luôn xin kèm JSON. */
export type DownloadOptions = RequestOptions & { readonly method?: 'GET' | 'POST'; readonly accept?: string }

export type ApiClient = {
  get<T>(path: string, options?: Omit<RequestOptions, 'body'>): Promise<T>
  post<T>(path: string, options?: RequestOptions): Promise<T>
  put<T>(path: string, options?: RequestOptions): Promise<T>
  patch<T>(path: string, options?: RequestOptions): Promise<T>
  delete<T>(path: string, options?: RequestOptions): Promise<T>
  /** Gửi tệp (ảnh, chữ ký) bằng multipart; dựng `form` bằng `proofForm` của `features/proof`. */
  postForm<T>(path: string, form: FormData, options?: Omit<RequestOptions, 'body'>): Promise<T>
  /** Tải tệp (PDF nhãn, ảnh) về dạng byte; máy chủ từ chối thì vẫn đọc mã từ phong bì JSON như mọi lượt gọi. */
  download(path: string, options?: DownloadOptions): Promise<Uint8Array>
}

/**
 * Mã 403 của bộ lọc máy chủ khi tài khoản không dùng được nghiệp vụ nữa: gói cước của công ty hết hạn, tài khoản dùng thử bị gắn cờ.
 * Mọi màn sau đó đều sẽ bị từ chối, nên app chuyển sang màn khoá thay vì báo lỗi ở từng màn.
 */
export const ACCOUNT_LOCK_CODES: readonly string[] = ['SUBSCRIPTION_EXPIRED', 'ACCOUNT_FLAGGED']

type Envelope = { success?: unknown; code?: unknown; data?: unknown; errors?: unknown }

const DEFAULT_TIMEOUT_MS = 15_000
/** Gửi ảnh qua mạng yếu, hay máy chủ dựng tệp (nhãn của cả chuyến), lâu hơn trả một bản ghi. */
const FILE_TIMEOUT_MS = 60_000
const JSON_ONLY = 'application/json'
const PDF = 'application/pdf'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function urlOf(baseUrl: string, path: string, query: RequestOptions['query']): string {
  const pairs = Object.entries(query ?? {}).filter((entry): entry is [string, string | number | boolean] => entry[1] !== undefined && entry[1] !== null)
  const search = pairs.map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`).join('&')
  return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}${search === '' ? '' : `?${search}`}`
}

function envelopeOf(payload: unknown): Envelope | null {
  return isRecord(payload) && 'success' in payload ? payload : null
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text()
  if (text.trim() === '') return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

export function createApiClient({
  baseUrl,
  accessToken,
  renewAccessToken,
  onUnauthenticated,
  onAccountLocked,
  fetch: fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: ApiClientOptions): ApiClient {
  async function tokenFrom(read: () => Promise<string | null>): Promise<string | null> {
    try {
      return await read()
    } catch (error) {
      // Máy chủ định danh không gia hạn phiên nữa: như backend trả 401. Endpoint mở (không đòi token) sẽ không bao giờ báo điều đó.
      if (isApiError(error) && error.code === 'UNAUTHENTICATED') onUnauthenticated?.()
      throw error
    }
  }

  type Outgoing = { readonly method: string; readonly url: string; readonly accept: string; readonly options: RequestOptions; readonly limitMs: number }

  async function sendOnce({ method, url, accept, options: { body, headers: extra }, limitMs }: Outgoing, token: string | null): Promise<Response> {
    const headers: Record<string, string> = { ...extra, Accept: accept }
    const form = body instanceof FormData
    // multipart: fetch tự đặt Content-Type kèm ranh giới của các phần
    if (body !== undefined && !form) headers['Content-Type'] = JSON_ONLY
    if (token !== null) headers.Authorization = `Bearer ${token}`

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), limitMs)
    try {
      return await fetchImpl(url, {
        method,
        headers,
        signal: controller.signal,
        ...(body === undefined ? {} : { body: form ? body : JSON.stringify(body) }),
      })
    } catch {
      throw new ApiError(controller.signal.aborted ? 'TIMEOUT' : 'NETWORK_ERROR')
    } finally {
      clearTimeout(timer)
    }
  }

  async function send(method: string, path: string, options: RequestOptions, accept: string, limitMs: number): Promise<Response> {
    const outgoing: Outgoing = { method, url: urlOf(baseUrl, path, options.query), accept, options, limitMs }
    const token = await tokenFrom(accessToken)
    const response = await sendOnce(outgoing, token)
    // Backend không nhận token (vừa hết hạn, hoặc phiên vừa được làm mới ở nơi khác): làm mới một lần rồi gọi lại; lần sau vẫn 401 mới
    // là phiên đã hết
    if (response.status === 401 && token !== null && renewAccessToken !== undefined) {
      const renewed = await tokenFrom(() => renewAccessToken(token))
      if (renewed !== null && renewed !== token) return sendOnce(outgoing, renewed)
    }
    return response
  }

  function reject(status: number, envelope: Envelope | null): never {
    if (status === 401) onUnauthenticated?.()
    const code = typeof envelope?.code === 'string' && envelope.code !== '' ? envelope.code : codeOfStatus(status)
    if (status === 403 && ACCOUNT_LOCK_CODES.includes(code)) onAccountLocked?.(code)
    throw new ApiError(code, { status, params: isRecord(envelope?.errors) ? envelope.errors : {} })
  }

  async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const response = await send(method, path, options, JSON_ONLY, options.timeoutMs ?? timeoutMs)
    const payload = await readJson(response)
    const envelope = envelopeOf(payload)
    if (!response.ok || envelope?.success === false) reject(response.status, envelope)
    return (envelope === null ? payload : envelope.data) as T
  }

  async function download(path: string, { method = 'GET', accept = PDF, ...options }: DownloadOptions = {}): Promise<Uint8Array> {
    const response = await send(method, path, options, `${accept}, ${JSON_ONLY}`, options.timeoutMs ?? FILE_TIMEOUT_MS)
    if (!response.ok) reject(response.status, envelopeOf(await readJson(response)))
    try {
      return new Uint8Array(await response.arrayBuffer())
    } catch {
      throw new ApiError('NETWORK_ERROR')
    }
  }

  return {
    get: (path, options) => request('GET', path, options),
    post: (path, options) => request('POST', path, options),
    put: (path, options) => request('PUT', path, options),
    patch: (path, options) => request('PATCH', path, options),
    delete: (path, options) => request('DELETE', path, options),
    postForm: (path, form, options) => request('POST', path, { timeoutMs: FILE_TIMEOUT_MS, ...options, body: form }),
    download,
  }
}
