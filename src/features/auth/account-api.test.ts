import { updateMyProfile } from './account-api'

const mockPut = jest.fn(async (_path: string, _options: unknown) => undefined)

jest.mock('@/data/config', () => ({ dataConfig: { sources: { auth: 'http' }, mode: 'mixed' } }))
jest.mock('@/data/http', () => ({ api: () => ({ put: mockPut }) }))
jest.mock('@/data/mock-db', () => ({ getMockDb: () => ({}) }))

test('xoá số điện thoại gửi chuỗi rỗng: máy chủ coi null là giữ số cũ', async () => {
  await updateMyProfile({ fullName: ' Phạm Quốc Dũng ', phoneNumber: '  ' })
  expect(mockPut).toHaveBeenCalledWith('/api/users/me', { body: { fullName: 'Phạm Quốc Dũng', phoneNumber: '' } })
})

test('có số thì gửi số đã bỏ khoảng trắng thừa', async () => {
  await updateMyProfile({ fullName: 'Phạm Quốc Dũng', phoneNumber: ' 0904 567 890 ' })
  expect(mockPut).toHaveBeenCalledWith('/api/users/me', { body: { fullName: 'Phạm Quốc Dũng', phoneNumber: '0904 567 890' } })
})
