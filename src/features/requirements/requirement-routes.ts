/** Đường dẫn của Yêu cầu giao trên app (bản web là `/yeu-cau-giao`). */

export const REQUIREMENT_LIST = '/company-requirements'

export function requirementPath(requirementId: string) {
  return { pathname: '/company-requirements/[requirementId]', params: { requirementId } } as const
}
