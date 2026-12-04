import { resolveDataConfig } from './config'

const KEYCLOAK = { keycloakUrl: 'http://localhost:8180/', keycloakRealm: 'loadmaster', keycloakClientId: 'loadmaster-mobile' }

describe('resolveDataConfig', () => {
  test('không khai gì: mọi feature dùng kho mẫu', () => {
    expect(resolveDataConfig({})).toEqual({
      sources: {
        auth: 'mock',
        driver: 'mock',
        payroll: 'mock',
        warehouse: 'mock',
        packages: 'mock',
        trips: 'mock',
        monitoring: 'mock',
        dashboard: 'mock',
        assistant: 'mock',
        support: 'mock',
        requirements: 'mock',
        fleet: 'mock',
        companyWarehouses: 'mock',
        push: 'mock',
      },
      apiUrl: null,
      keycloak: null,
      mode: 'mock',
    })
  })

  test('đăng nhập backend thì mọi màn của app đọc API: không màn nào trộn dữ liệu mẫu vào tài khoản thật', () => {
    const config = resolveDataConfig({ httpFeatures: ' auth ', apiUrl: 'http://10.0.2.2:8080/', ...KEYCLOAK })
    expect(config).toEqual({
      sources: {
        auth: 'http',
        driver: 'http',
        payroll: 'http',
        warehouse: 'http',
        packages: 'http',
        trips: 'http',
        monitoring: 'http',
        dashboard: 'http',
        assistant: 'http',
        support: 'http',
        requirements: 'http',
        fleet: 'http',
        companyWarehouses: 'http',
        push: 'http',
      },
      apiUrl: 'http://10.0.2.2:8080',
      keycloak: { issuer: 'http://localhost:8180/realms/loadmaster', clientId: 'loadmaster-mobile' },
      mode: 'http',
    })
  })

  test('khai thiếu vài feature trong danh sách: Tổng quan, Chuyến, Giám sát của quản lý công ty vẫn đọc API', () => {
    const config = resolveDataConfig({ httpFeatures: 'auth,driver,warehouse', apiUrl: 'http://10.0.2.2:8080/', ...KEYCLOAK })
    expect(config.sources.trips).toBe('http')
    expect(config.sources.monitoring).toBe('http')
    expect(config.sources.dashboard).toBe('http')
  })

  test('đăng nhập trên kho mẫu thì màn kho và Tra cứu kiện vẫn ở kho mẫu', () => {
    const config = resolveDataConfig({})
    expect(config.sources.warehouse).toBe('mock')
    expect(config.sources.packages).toBe('mock')
  })

  test('mặc định http: mọi feature dùng backend', () => {
    expect(resolveDataConfig({ defaultSource: 'HTTP', apiUrl: 'https://api.example.test', ...KEYCLOAK }).mode).toBe('http')
  })

  test('tên feature lạ là lỗi, không bị bỏ qua', () => {
    expect(() => resolveDataConfig({ httpFeatures: 'auth,trip', apiUrl: 'http://x.test', ...KEYCLOAK })).toThrow(/trip/)
  })

  test('dùng backend mà thiếu địa chỉ là lỗi', () => {
    expect(() => resolveDataConfig({ httpFeatures: 'auth', ...KEYCLOAK })).toThrow(/EXPO_PUBLIC_API_URL/)
  })

  test('feature dùng backend trong khi đăng nhập còn giả lập là lỗi', () => {
    expect(() => resolveDataConfig({ httpFeatures: 'driver', apiUrl: 'http://x.test' })).toThrow(/auth/)
  })

  test('đăng nhập bằng backend mà thiếu một biến Keycloak là lỗi', () => {
    expect(() => resolveDataConfig({ httpFeatures: 'auth', apiUrl: 'http://x.test', ...KEYCLOAK, keycloakClientId: ' ' })).toThrow(
      /EXPO_PUBLIC_KEYCLOAK_CLIENT_ID/,
    )
  })
})
