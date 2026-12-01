import { createApiClient } from './api-client'
import { ApiError } from './api-error'

type Call = { url: string; init: RequestInit }

function respond(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, text: async () => (body === undefined ? '' : JSON.stringify(body)) } as Response
}

function clientWith(response: Response | (() => Promise<Response>), token: string | null = 'TOKEN') {
  const calls: Call[] = []
  const onUnauthenticated = jest.fn()
  const client = createApiClient({
    baseUrl: 'http://api.test',
    accessToken: async () => token,
    onUnauthenticated,
    fetch: (async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      return typeof response === 'function' ? response() : response
    }) as unknown as typeof fetch,
    timeoutMs: 20,
  })
  return { client, calls, onUnauthenticated }
}

/** Phản hồi là tệp: thân đọc bằng `arrayBuffer`. */
function file(bytes: readonly number[]) {
  return { ok: true, status: 200, arrayBuffer: async () => Uint8Array.from(bytes).buffer } as Response
}

async function failure(run: () => Promise<unknown>): Promise<ApiError> {
  try {
    await run()
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  throw new Error('lượt gọi không ném lỗi')
}

describe('createApiClient', () => {
  test('mở phong bì của backend và trả phần data', async () => {
    const { client, calls } = clientWith(respond(200, { success: true, data: [{ id: 7 }] }))
    await expect(client.get('/api/driver/trips', { query: { page: 0, q: 'biên hoà', skip: undefined } })).resolves.toEqual([{ id: 7 }])
    expect(calls[0]?.url).toBe('http://api.test/api/driver/trips?page=0&q=bi%C3%AAn%20ho%C3%A0')
    expect(calls[0]?.init.headers).toMatchObject({ Authorization: 'Bearer TOKEN', Accept: 'application/json' })
  })

  test('gửi body dạng JSON; chưa đăng nhập thì không gắn Authorization', async () => {
    const { client, calls } = clientWith(respond(200, { success: true, data: null }), null)
    await client.post('/api/driver/stops/3/complete', { body: { note: 'xong' } })
    expect(calls[0]?.init).toMatchObject({ method: 'POST', body: '{"note":"xong"}' })
    expect(calls[0]?.init.headers).toMatchObject({ 'Content-Type': 'application/json' })
    expect(calls[0]?.init.headers).not.toHaveProperty('Authorization')
  })

  test('gắn header riêng của lượt gọi (Idempotency-Key), không để nó đè Authorization hay Accept', async () => {
    const { client, calls } = clientWith(respond(200, { success: true, data: null }))
    await client.post('/api/warehouse/vehicle-presence/3/check-in', {
      body: { vehicleId: 9 },
      headers: { 'Idempotency-Key': 'k-1', Authorization: 'Bearer KHAC', Accept: 'text/plain' },
    })
    expect(calls[0]?.init.headers).toMatchObject({ 'Idempotency-Key': 'k-1', Authorization: 'Bearer TOKEN', Accept: 'application/json' })
  })

  test('lỗi nghiệp vụ: giữ mã của backend, mã HTTP và tham số', async () => {
    const { client } = clientWith(respond(409, { success: false, code: 'USER_ALREADY_EXISTS', message: 'không dùng', errors: { email: 'a@b.vn' } }))
    const error = await failure(() => client.post('/api/users'))
    expect(error).toMatchObject({ code: 'USER_ALREADY_EXISTS', status: 409, params: { email: 'a@b.vn' } })
  })

  test('401 không kèm mã: UNAUTHENTICATED và báo cho nơi giữ phiên', async () => {
    const { client, onUnauthenticated } = clientWith(respond(401, undefined))
    expect((await failure(() => client.get('/api/users/me'))).code).toBe('UNAUTHENTICATED')
    expect(onUnauthenticated).toHaveBeenCalledTimes(1)
  })

  test('không gia hạn được phiên: không gọi backend, báo cho nơi giữ phiên; lỗi mạng lúc gia hạn thì không', async () => {
    const onUnauthenticated = jest.fn()
    const fetchImpl = jest.fn()
    const clientFor = (error: ApiError) =>
      createApiClient({
        baseUrl: 'http://api.test',
        accessToken: () => Promise.reject(error),
        onUnauthenticated,
        fetch: fetchImpl as unknown as typeof fetch,
      })
    expect((await failure(() => clientFor(new ApiError('UNAUTHENTICATED')).get('/api/driver/trips'))).code).toBe('UNAUTHENTICATED')
    expect(onUnauthenticated).toHaveBeenCalledTimes(1)
    expect((await failure(() => clientFor(new ApiError('NETWORK_ERROR')).get('/api/driver/trips'))).code).toBe('NETWORK_ERROR')
    expect(onUnauthenticated).toHaveBeenCalledTimes(1)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  test('403 → UNAUTHORIZED, 500 không đọc được → SERVER_ERROR', async () => {
    expect((await failure(() => clientWith(respond(403, undefined)).client.get('/x'))).code).toBe('UNAUTHORIZED')
    const broken = { ok: false, status: 500, text: async () => '<html>' } as Response
    expect((await failure(() => clientWith(broken).client.get('/x'))).code).toBe('SERVER_ERROR')
  })

  test('mất mạng → NETWORK_ERROR', async () => {
    const { client } = clientWith(async () => {
      throw new TypeError('Network request failed')
    })
    expect(await failure(() => client.get('/x'))).toMatchObject({ code: 'NETWORK_ERROR', status: 0 })
  })

  describe('backend trả 401 khi có cách làm mới token', () => {
    /** Client gọi lần lượt các phản hồi; `renew` là việc làm mới token của nơi giữ phiên. */
    function retrying(responses: readonly Response[], renew: (rejected: string) => Promise<string | null>) {
      const tokens: (string | undefined)[] = []
      const queue = [...responses]
      const onUnauthenticated = jest.fn()
      const renewAccessToken = jest.fn(renew)
      const client = createApiClient({
        baseUrl: 'http://api.test',
        accessToken: async () => 'OLD',
        renewAccessToken,
        onUnauthenticated,
        fetch: (async (_url: string, init: RequestInit) => {
          tokens.push((init.headers as Record<string, string>).Authorization)
          const next = queue.shift()
          if (next === undefined) throw new Error('hết phản hồi giả')
          return next
        }) as unknown as typeof fetch,
      })
      return { client, tokens, onUnauthenticated, renewAccessToken }
    }

    test('làm mới một lần rồi gọi lại bằng token mới; không đăng xuất', async () => {
      const { client, tokens, onUnauthenticated, renewAccessToken } = retrying(
        [respond(401, undefined), respond(200, { success: true, data: { id: 1 } })],
        async () => 'NEW',
      )
      await expect(client.post('/api/driver/location', { body: { lat: 1 } })).resolves.toEqual({ id: 1 })
      expect(renewAccessToken).toHaveBeenCalledWith('OLD')
      expect(tokens).toEqual(['Bearer OLD', 'Bearer NEW'])
      expect(onUnauthenticated).not.toHaveBeenCalled()
    })

    test('gọi lại vẫn 401: UNAUTHENTICATED, đăng xuất, không làm mới lần hai', async () => {
      const { client, tokens, onUnauthenticated, renewAccessToken } = retrying([respond(401, undefined), respond(401, undefined)], async () => 'NEW')
      expect((await failure(() => client.get('/api/users/me'))).code).toBe('UNAUTHENTICATED')
      expect(renewAccessToken).toHaveBeenCalledTimes(1)
      expect(tokens).toHaveLength(2)
      expect(onUnauthenticated).toHaveBeenCalledTimes(1)
    })

    test('Keycloak không gia hạn phiên nữa: không gọi lại, đăng xuất', async () => {
      const { client, tokens, onUnauthenticated } = retrying([respond(401, undefined)], () => Promise.reject(new ApiError('UNAUTHENTICATED')))
      expect((await failure(() => client.get('/api/users/me'))).code).toBe('UNAUTHENTICATED')
      expect(tokens).toHaveLength(1)
      expect(onUnauthenticated).toHaveBeenCalledTimes(1)
    })

    test('mất mạng lúc làm mới: lỗi mạng, không đăng xuất', async () => {
      const { client, onUnauthenticated } = retrying([respond(401, undefined)], () => Promise.reject(new ApiError('NETWORK_ERROR')))
      expect((await failure(() => client.get('/api/users/me'))).code).toBe('NETWORK_ERROR')
      expect(onUnauthenticated).not.toHaveBeenCalled()
    })
  })

  describe('gửi tệp (multipart)', () => {
    test('gửi nguyên FormData, để fetch tự đặt Content-Type kèm ranh giới', async () => {
      const { client, calls } = clientWith(respond(200, { success: true, data: { stopId: 902 } }))
      const form = new FormData()
      form.append('recipientName', 'Chị Hoa')
      await expect(client.postForm('/api/driver/stops/902/proof', form, { headers: { 'Idempotency-Key': 'abc-12345' } })).resolves.toEqual({ stopId: 902 })
      expect(calls[0]?.url).toBe('http://api.test/api/driver/stops/902/proof')
      expect(calls[0]?.init.method).toBe('POST')
      expect(calls[0]?.init.body).toBe(form)
      expect(calls[0]?.init.headers).toMatchObject({ Authorization: 'Bearer TOKEN', Accept: 'application/json', 'Idempotency-Key': 'abc-12345' })
      expect(calls[0]?.init.headers).not.toHaveProperty('Content-Type')
    })

    test('máy chủ từ chối: giữ mã của phong bì', async () => {
      const { client } = clientWith(respond(400, { success: false, code: 'DELIVERY_PROOF_EMPTY' }))
      expect(await failure(() => client.postForm('/x', new FormData()))).toMatchObject({ code: 'DELIVERY_PROOF_EMPTY', status: 400 })
    })
  })

  describe('tải tệp', () => {
    test('tải ảnh: xin đúng loại ảnh, lỗi vẫn xin JSON', async () => {
      const { client, calls } = clientWith(file([0xff, 0xd8]))
      await client.download('/api/trips/41/proofs/files/7', { accept: 'image/*' })
      expect(calls[0]?.init.headers).toMatchObject({ Accept: 'image/*, application/json' })
    })

    test('trả nguyên các byte của tệp; lỗi vẫn xin JSON để đọc được mã', async () => {
      const { client, calls } = clientWith(file([0x25, 0x50, 0x44, 0x46]))
      const bytes = await client.download('/api/packages/export/labels/trip/TRIP-1')
      expect(Array.from(bytes)).toEqual([0x25, 0x50, 0x44, 0x46])
      expect(calls[0]?.url).toBe('http://api.test/api/packages/export/labels/trip/TRIP-1')
      expect(calls[0]?.init.method).toBe('GET')
      expect(calls[0]?.init.headers).toMatchObject({ Authorization: 'Bearer TOKEN', Accept: 'application/pdf, application/json' })
    })

    test('gửi thân JSON khi tải bằng POST', async () => {
      const { client, calls } = clientWith(file([1]))
      await client.download('/api/packages/export/labels', { method: 'POST', body: { packageIds: [4, 5] } })
      expect(calls[0]?.init).toMatchObject({ method: 'POST', body: '{"packageIds":[4,5]}' })
      expect(calls[0]?.init.headers).toMatchObject({ 'Content-Type': 'application/json' })
    })

    test('máy chủ từ chối: giữ mã của phong bì, không trả byte nào', async () => {
      const { client } = clientWith(respond(409, { success: false, code: 'TRIP_HAS_NO_PACKAGES' }))
      expect(await failure(() => client.download('/x'))).toMatchObject({ code: 'TRIP_HAS_NO_PACKAGES', status: 409 })
    })

    test('401 khi không làm mới được: UNAUTHENTICATED và báo cho nơi giữ phiên', async () => {
      const { client, onUnauthenticated } = clientWith(respond(401, undefined))
      expect((await failure(() => client.download('/x'))).code).toBe('UNAUTHENTICATED')
      expect(onUnauthenticated).toHaveBeenCalledTimes(1)
    })

    test('đứt mạng lúc đang nhận tệp: lỗi mạng', async () => {
      const broken = { ok: true, status: 200, arrayBuffer: () => Promise.reject(new TypeError('terminated')) } as unknown as Response
      expect((await failure(() => clientWith(broken).client.download('/x'))).code).toBe('NETWORK_ERROR')
    })
  })

  test('quá thời gian chờ → TIMEOUT', async () => {
    const calls: AbortSignal[] = []
    const client = createApiClient({
      baseUrl: 'http://api.test',
      accessToken: async () => null,
      timeoutMs: 10,
      fetch: ((_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          calls.push(init.signal as AbortSignal)
          init.signal?.addEventListener('abort', () => reject(new Error('aborted')))
        })) as unknown as typeof fetch,
    })
    expect((await failure(() => client.get('/x'))).code).toBe('TIMEOUT')
    expect(calls[0]?.aborted).toBe(true)
  })

  test('lượt gọi tự đặt giới hạn thời gian thì không theo giới hạn của client', async () => {
    jest.useFakeTimers()
    try {
      const calls: AbortSignal[] = []
      const client = createApiClient({
        baseUrl: 'http://api.test',
        accessToken: async () => null,
        timeoutMs: 10,
        fetch: ((_url: string, init: RequestInit) => {
          calls.push(init.signal as AbortSignal)
          return new Promise(() => {})
        }) as unknown as typeof fetch,
      })
      void client.post('/x', { body: {}, timeoutMs: 1_000 }).catch(() => {})
      await Promise.resolve()
      await Promise.resolve()
      jest.advanceTimersByTime(500)
      expect(calls[0]?.aborted).toBe(false)
      jest.advanceTimersByTime(600)
      expect(calls[0]?.aborted).toBe(true)
    } finally {
      jest.useRealTimers()
    }
  })
})

describe('tài khoản bị khoá ở máy chủ', () => {
  function lockedClient(status: number, code: string) {
    const onAccountLocked = jest.fn()
    const client = createApiClient({
      baseUrl: 'http://api.test',
      accessToken: async () => 'TOKEN',
      onAccountLocked,
      fetch: (async () => respond(status, { success: false, code })) as unknown as typeof fetch,
    })
    return { client, onAccountLocked }
  }

  test.each(['SUBSCRIPTION_EXPIRED', 'ACCOUNT_FLAGGED'])('403 %s: lỗi giữ mã, báo cho nơi giữ phiên', async (code) => {
    const { client, onAccountLocked } = lockedClient(403, code)
    expect(await failure(() => client.get('/api/driver/trips'))).toMatchObject({ code, status: 403 })
    expect(onAccountLocked).toHaveBeenCalledWith(code)
  })

  test('403 vì thiếu quyền, hay mã khoá đi kèm mã HTTP khác: không báo', async () => {
    const forbidden = lockedClient(403, 'ACCESS_DENIED')
    await failure(() => forbidden.client.get('/x'))
    expect(forbidden.onAccountLocked).not.toHaveBeenCalled()
    const other = lockedClient(409, 'SUBSCRIPTION_EXPIRED')
    await failure(() => other.client.post('/api/credits/top-up'))
    expect(other.onAccountLocked).not.toHaveBeenCalled()
  })
})
