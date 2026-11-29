/**
 * Bản mobile của `load-plans-backend-api.ts` của web: chỉ các kiểu mà file chép từ web (`viewer3d/scene-types.ts`) import. Lớp gọi máy chủ
 * về phương án của web không chạy ở mobile.
 */
export type { PlacementReason, PlacementWhy, PlanScore, ScoreComponent, ScoreComponentCode, ScoreTerm } from './plan-score-dto'
