import { appLinksOf } from './app-links'

const link = (to: string, label = 'Mở') => ({ label, to })

describe('appLinksOf: liên kết của trợ lý → màn của app', () => {
  test('route web có màn trên app thì đổi sang tab của vai trò; route không có màn bị bỏ', () => {
    const links = [link('/tai-xe', 'Chuyến của tôi'), link('/bang-gia', 'Bảng giá'), link('/chuyen/TRIP-0041', 'Chuyến'), link('/ho-so', 'Hồ sơ')]
    expect(appLinksOf(links, 'driver')).toEqual([
      { label: 'Chuyến của tôi', href: '/trips' },
      { label: 'Hồ sơ', href: '/profile' },
    ])
  })

  test('phiếu lương theo vai trò; tra cứu kiện chỉ của kho', () => {
    expect(appLinksOf([link('/phieu-luong'), link('/tra-cuu-kien', 'Tra cứu')], 'warehouse')).toEqual([
      { label: 'Mở', href: '/warehouse-payroll' },
      { label: 'Tra cứu', href: '/lookup' },
    ])
    expect(appLinksOf([link('/phieu-luong'), link('/tra-cuu-kien'), link('/kho')], 'driver')).toEqual([{ label: 'Mở', href: '/payroll' }])
    expect(appLinksOf([link('/phieu-luong'), link('/bang-luong'), link('/tra-cuu-kien')], 'dispatcher')).toEqual([{ label: 'Mở', href: '/dispatcher-payroll' }])
  })

  test('quản lý công ty: bốn tab của mình và chi tiết chuyến; màn app không có bị bỏ', () => {
    expect(appLinksOf([link('/tong-quan', 'Bảng điều khiển'), link('/giam-sat', 'Giám sát'), link('/bang-luong', 'Bảng lương')], 'companyManager')).toEqual([
      { label: 'Bảng điều khiển', href: '/overview' },
      { label: 'Giám sát', href: '/monitoring' },
      { label: 'Bảng lương', href: '/company-payroll' },
    ])
    expect(appLinksOf([link('/chuyen', 'Chuyến hàng'), link('/chuyen/TRIP-0041', 'TRIP-0041'), link('/chuyen/TRIP-0052', 'TRIP-0052')], 'companyManager')).toEqual([
      { label: 'Chuyến hàng', href: '/trip-list' },
      { label: 'TRIP-0041', href: { pathname: '/trip-detail/[tripId]', params: { tripId: 'TRIP-0041' } } },
      { label: 'TRIP-0052', href: { pathname: '/trip-detail/[tripId]', params: { tripId: 'TRIP-0052' } } },
    ])
    const missing = [link('/chuyen/TRIP-0041/phuong-an'), link('/chuyen/TRIP-0041/so-sanh'), link('/yeu-cau-giao'), link('/doi-xe'), link('/kien-hang'), link('/kho')]
    expect(appLinksOf(missing, 'companyManager')).toEqual([])
  })

  test('cùng một chuyến gợi ý hai lần thì còn một nút', () => {
    expect(appLinksOf([link('/chuyen/TRIP-0041', 'A'), link('/chuyen/TRIP-0041?tab=kien', 'B')], 'companyManager').map((item) => item.label)).toEqual(['A'])
  })

  test('bỏ truy vấn, neo; không nhận liên kết ra ngoài app, nhãn trống; không trùng màn; tối đa ba', () => {
    expect(appLinksOf([link('/kho?chuyen=41#x', 'Kho')], 'warehouse')).toEqual([{ label: 'Kho', href: '/warehouse' }])
    expect(appLinksOf([link('https://example.com/kho'), link('//example.com/kho'), link('/kho', '  ')], 'warehouse')).toEqual([])
    const many = [link('/kho', 'A'), link('/kho', 'B'), link('/tra-cuu-kien', 'C'), link('/phieu-luong', 'D'), link('/ho-so', 'E')]
    expect(appLinksOf(many, 'warehouse').map((item) => item.label)).toEqual(['A', 'C', 'D'])
  })
})
