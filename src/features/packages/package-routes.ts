/** Đường dẫn của Kho kiện trên app (bản web là `/kien-hang`). */

export const PACKAGE_LIST = '/company-packages'
export const PACKAGE_NEW = '/company-packages/new'
export const PACKAGE_TYPES = '/company-packages/types'
export const PACKAGE_TYPE_NEW = '/company-packages/types/new'

export function packagePath(packageId: string) {
  return { pathname: '/company-packages/[packageId]', params: { packageId } } as const
}

export function packageEditPath(packageId: string) {
  return { pathname: '/company-packages/edit/[packageId]', params: { packageId } } as const
}

export function packageTypePath(typeId: string) {
  return { pathname: '/company-packages/types/[typeId]', params: { typeId } } as const
}
