/** Đường dẫn của Kho kiện trên app (bản web là `/kien-hang`). */

export const PACKAGE_LIST = '/company-packages'

export function packagePath(packageId: string) {
  return { pathname: '/company-packages/[packageId]', params: { packageId } } as const
}
