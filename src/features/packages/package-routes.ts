/** Đường dẫn của Kho kiện trên app (bản web là `/kien-hang`). */

export const PACKAGE_LIST = '/company-packages'
export const PACKAGE_NEW = '/company-packages/new'

export function packagePath(packageId: string) {
  return { pathname: '/company-packages/[packageId]', params: { packageId } } as const
}

export function packageEditPath(packageId: string) {
  return { pathname: '/company-packages/edit/[packageId]', params: { packageId } } as const
}
