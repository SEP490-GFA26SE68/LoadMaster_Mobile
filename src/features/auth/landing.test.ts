import { ROLES, type Role } from '@/types/user'

import { hasScreen, hasTab, landingOf, scopeNote, WORK_SCREENS, WORK_TABS, type WorkTab } from './landing'

/** Tab làm việc của từng vai trò trên app, theo thứ tự trên thanh — phạm vi app đã duyệt. */
const EXPECTED: Readonly<Record<Role, readonly WorkTab[]>> = {
  systemAdmin: [],
  systemManager: [],
  systemSupporter: [],
  companyAdmin: [],
  companyManager: ['overview', 'trip-list', 'monitoring', 'company-payroll'],
  dispatcher: ['trip-list', 'monitoring', 'dispatcher-payroll'],
  warehouse: ['warehouse', 'lookup', 'packages', 'warehouse-payroll'],
  driver: ['trips', 'open-trips', 'payroll'],
}

describe('tab làm việc theo vai trò', () => {
  test('tài xế có tab open-trips, các vai trò khác không có', () => {
    expect(hasTab('driver', 'open-trips' as any)).toBe(true)
    for (const role of ROLES) {
      if (role !== 'driver') {
        expect(hasTab(role, 'open-trips' as any)).toBe(false)
      }
    }
  })
  test.each(ROLES)('%s: đúng các tab của phạm vi app, màn chính là tab đầu tiên', (role) => {
    const tabs = WORK_TABS.filter((tab) => hasTab(role, tab))
    expect(tabs).toEqual(EXPECTED[role])
    expect(landingOf(role)).toBe(tabs[0] === undefined ? '/account' : `/${tabs[0]}`)
    expect(scopeNote(role)).toBe(tabs.length === 0 ? 'webOnly' : null)
  })

  test('điều phối viên có quyền bảng điều khiển và tra cứu kiện nhưng hai màn đó của họ ở bản web: không có tab', () => {
    expect(hasTab('dispatcher', 'overview')).toBe(false)
    expect(hasTab('dispatcher', 'lookup')).toBe(false)
  })

  test('phiếu lương của ai chỉ người đó có tab, bảng lương công ty chỉ của quản lý công ty', () => {
    for (const role of ROLES) {
      expect(hasTab(role, 'warehouse-payroll')).toBe(role === 'warehouse')
      expect(hasTab(role, 'payroll')).toBe(role === 'driver')
      expect(hasTab(role, 'dispatcher-payroll')).toBe(role === 'dispatcher')
      expect(hasTab(role, 'company-payroll')).toBe(role === 'companyManager')
    }
  })

  test('chưa đăng nhập thì không có tab nào', () => {
    for (const tab of WORK_TABS) expect(hasTab(undefined, tab)).toBe(false)
  })
})

describe('màn chồng theo vai trò', () => {
  test.each(ROLES)('%s: quản lý công ty đủ bốn màn, nhân viên kho chỉ kho kiện, vai trò khác không có', (role) => {
    const expected: Partial<Record<Role, readonly string[]>> = {
      companyManager: ['company-requirements', 'fleet', 'company-warehouses', 'company-packages'],
      warehouse: ['company-packages'],
    }
    expect(WORK_SCREENS.filter((screen) => hasScreen(role, screen))).toEqual(expected[role] ?? [])
  })

  test('điều phối viên có quyền xem yêu cầu giao, đội xe, kho kiện nhưng màn đó của họ ở bản web', () => {
    expect(hasScreen('dispatcher', 'company-requirements')).toBe(false)
    expect(hasScreen('dispatcher', 'fleet')).toBe(false)
    expect(hasScreen('dispatcher', 'company-packages')).toBe(false)
    expect(hasTab('dispatcher', 'packages')).toBe(false)
  })

  test('chưa đăng nhập thì không có màn nào', () => {
    for (const screen of WORK_SCREENS) expect(hasScreen(undefined, screen)).toBe(false)
  })
})
