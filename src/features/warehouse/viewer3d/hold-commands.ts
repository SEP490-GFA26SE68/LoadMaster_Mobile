import type { Locale } from '@/lib/i18n'
import type { Revision, Trip } from '@/lib/mock-db'

import type { ServerLoadingSession, ServerPlacement } from '../warehouse-server-model'
import type { EmbedCommand } from './embed-bridge'

/**
 * Lệnh vẽ khung 3D ở bước xếp của phiên máy chủ: DTO phiên thô (bản nhúng tự dựng scene bằng hàm của web) và mã chỗ xếp của bước đang
 * hỏi — mã của app là `String(placementId)`, cùng mã bản nhúng dùng. Kiện hỏng bỏ lại kho bản nhúng tự suy từ kết quả `DAMAGED` của phiên.
 */
export function serverLoadingCommand(session: ServerLoadingSession, current: ServerPlacement | undefined, locale: Locale): EmbedCommand {
  return {
    kind: 'render',
    locale,
    mode: 'loading',
    source: { kind: 'server', session: session.source },
    currentId: current?.id ?? null,
    leftOutIds: [],
    selectedId: null,
  }
}

/**
 * Lệnh vẽ khung 3D ở bước xếp của kho mẫu: đúng các trường `adaptResult` đọc (chuyến: mã, điểm giao, phiên bản dữ liệu; phương án: request,
 * kết quả, cờ thứ tự tính lại) và kiện hỏng bị bỏ lại kho. Kho mẫu của app chưa đọc kiểu thân của loại xe: không gửi, bản nhúng tự chọn
 * dáng theo số như web khi loại xe chưa khai.
 */
export function mockLoadingCommand(
  trip: Pick<Trip, 'id' | 'stops' | 'inputVersion'>,
  plan: Pick<Revision, 'request' | 'result' | 'ordersRecomputed'>,
  currentId: string | null,
  leftOutIds: readonly string[],
  locale: Locale,
): EmbedCommand {
  return {
    kind: 'render',
    locale,
    mode: 'loading',
    source: {
      kind: 'mock',
      trip: { id: trip.id, stops: trip.stops, inputVersion: trip.inputVersion },
      revision: { request: plan.request, result: plan.result, ordersRecomputed: plan.ordersRecomputed },
    },
    currentId,
    leftOutIds,
    selectedId: null,
  }
}

/**
 * Lệnh vẽ của màn xem phương án đã duyệt (chỉ đọc): không có bước đang hỏi, mọi kiện của phương án hiện ra; kiện đang chọn (từ danh sách
 * hay chạm trên khung) được làm nổi.
 */
export function serverPreviewCommand(session: Pick<ServerLoadingSession, 'source'>, selectedId: string | null, locale: Locale): EmbedCommand {
  return {
    kind: 'render',
    locale,
    mode: 'preview',
    source: { kind: 'server', session: session.source },
    currentId: null,
    leftOutIds: [],
    selectedId,
  }
}
