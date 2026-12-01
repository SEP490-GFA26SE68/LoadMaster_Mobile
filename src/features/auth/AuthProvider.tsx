import { useQueryClient } from '@tanstack/react-query'
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Alert } from 'react-native'

import { ApiError, connectAuth } from '@/data/http'
import { clearReadCopies } from '@/features/driver/offline/read-copies'
import { leavePush } from '@/features/push/push-session'
import { useT } from '@/lib/i18n'
import { isMobileRole, type User } from '@/types/user'

import { lockedUser } from './account-lock'
import type { AuthAdapter } from './auth-adapter'
import { authAdapter } from './auth-api'
import { can, type Permission } from './permissions'
import { clearSession, onSessionStoreProblem, readSession, saveSession } from './session-store'

type AuthState =
  | { readonly status: 'restoring' }
  | { readonly status: 'signedOut' }
  | { readonly status: 'signedIn'; readonly user: User; readonly restored: boolean }

type AuthValue = {
  readonly status: AuthState['status']
  readonly user: User | null
  /** Phiên mở lại từ kho khoá của máy, không phải vừa nhập mật khẩu: khoá ứng dụng (`AppLockGate`) chỉ hỏi ở phiên như vậy. */
  readonly restored: boolean
  /** `unreadable`: mở app không đọc được phiên đã cất trên máy — màn đăng nhập nói vì sao phải đăng nhập lại. */
  readonly sessionNotice: 'unreadable' | null
  dismissSessionNotice(): void
  /** Thất bại thì ném lỗi có mã (`dataErrorMessage`); không cất gì. */
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  updateUser(updates: Partial<User>): void
}

const AuthContext = createContext<AuthValue | null>(null)

/**
 * Giữ phiên đăng nhập của app. Mở app: đọc phiên đã cất và hỏi adapter có mở lại được không. Đăng nhập và đăng xuất đều **xoá sạch
 * cache truy vấn** và bản đọc của tài xế trên máy: dữ liệu đã lọc cho người trước không hiện cho người sau trên cùng máy (như bản web).
 * Kho khoá của máy từ chối (`session-store.ts`) thì báo người dùng: không đọc được → câu trên màn đăng nhập; không cất được → hộp báo một
 * lần, vì phiên chỉ sống tới khi đóng app.
 * `adapter` chỉ truyền trong test.
 */
export function AuthProvider({ children, adapter: injected }: { children: ReactNode; adapter?: AuthAdapter }) {
  const t = useT()
  const queryClient = useQueryClient()
  const adapter = useMemo(() => injected ?? authAdapter(), [injected])
  const [state, setState] = useState<AuthState>({ status: 'restoring' })
  const [sessionNotice, setSessionNotice] = useState<'unreadable' | null>(null)

  useEffect(
    () =>
      onSessionStoreProblem((problem) => {
        if (problem === 'unreadable') setSessionNotice('unreadable')
        else Alert.alert(t('auth.sessionStore.notSavedTitle'), t('auth.sessionStore.notSaved'))
      }),
    [t],
  )

  const signOut = useCallback(async () => {
    // Lệnh bỏ máy khỏi thông báo đẩy mang token của phiên này, nên gửi trước khi adapter đóng phiên
    const leaving = leavePush()
    setState({ status: 'signedOut' })
    queryClient.clear()
    clearReadCopies()
    // Adapter quên phiên ngay trong phần chạy đồng bộ của nó: lượt làm mới token đang dở không cất lại phiên vừa xoá dưới đây
    const closing = adapter.signOut().catch(() => undefined)
    await clearSession()
    // Phiên phía nguồn dữ liệu đóng sau cùng: người dùng đã ra khỏi app dù lượt gọi này có lỗi.
    await closing
    await leaving
  }, [adapter, queryClient])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const saved = await readSession()
      const session = saved === null ? null : await adapter.restore(saved).catch(() => null)
      if (cancelled) return
      // Phiên đã cất hết hiệu lực thì xoá; mở lại được thì cất bản adapter trả (token làm mới lúc mở app có thể đã đổi)
      if (saved !== null && session?.saved !== saved) {
        if (session === null) await clearSession()
        else await saveSession(session.saved)
      }
      setState(session === null ? { status: 'signedOut' } : { status: 'signedIn', user: session.user, restored: true })
    })()
    return () => {
      cancelled = true
    }
  }, [adapter])

  // Máy chủ vừa từ chối vì tài khoản bị khoá giữa lúc dùng (gói cước hết hạn, bị gắn cờ): đọc lại hồ sơ để màn khoá hiện ra
  // (`account-lock.ts`). Một lượt đọc cho mọi lượt gọi bị từ chối cùng lúc; đọc không được thì tin mã máy chủ vừa trả.
  const relocking = useRef<Promise<void> | null>(null)
  const recheckAccount = useCallback(
    (code: string) => {
      if (relocking.current !== null) return
      const run = (async () => {
        const session = await Promise.resolve(adapter.refresh?.()).catch(() => null)
        if (session == null) {
          setState((previous) => (previous.status === 'signedIn' ? { ...previous, user: lockedUser(previous.user, code) } : previous))
          return
        }
        await saveSession(session.saved)
        setState((previous) => (previous.status === 'signedIn' ? { ...previous, user: session.user } : previous))
      })()
      relocking.current = run.finally(() => {
        relocking.current = null
      })
    },
    [adapter],
  )

  useEffect(() => {
    connectAuth({
      accessToken: () => adapter.accessToken(),
      renewAccessToken: (rejected) => adapter.renewAccessToken(rejected),
      onUnauthenticated: () => void signOut(),
      onAccountLocked: recheckAccount,
      // Đọc thẳng từ adapter, không từ state: màn mở ngay sau khi đăng nhập gọi backend trước khi effect này kịp chạy lại
      userId: () => adapter.backendUserId(),
    })
  }, [adapter, recheckAccount, signOut])

  const value = useMemo<AuthValue>(
    () => ({
      status: state.status,
      user: state.status === 'signedIn' ? state.user : null,
      restored: state.status === 'signedIn' && state.restored,
      sessionNotice,
      dismissSessionNotice: () => setSessionNotice(null),
      async signIn(email, password) {
        const session = await adapter.signIn(email, password)
        if (!isMobileRole(session.user.role)) {
          await adapter.signOut().catch(() => undefined)
          throw new ApiError('ROLE_NOT_SUPPORTED')
        }
        queryClient.clear()
        setSessionNotice(null)
        await saveSession(session.saved)
        setState({ status: 'signedIn', user: session.user, restored: false })
      },
      signOut,
      updateUser(updates) {
        setState((previous) => (previous.status === 'signedIn' ? { ...previous, user: { ...previous.user, ...updates } } : previous))
      },
    }),
    [adapter, queryClient, sessionNotice, signOut, state],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): AuthValue {
  const value = use(AuthContext)
  if (!value) throw new Error('useAuth phải nằm trong <AuthProvider>')
  return value
}

/** Hỏi quyền của người đang đăng nhập theo ma trận quyền chép từ web. Backend vẫn kiểm lại ở máy chủ. */
export function useCan(): (permission: Permission) => boolean {
  const { user } = useAuth()
  return useCallback((permission: Permission) => can(user?.role, permission), [user?.role])
}
