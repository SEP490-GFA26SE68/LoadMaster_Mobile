import { emptyPackageForm, packageEditOf, packageFormSchema, packageFormValues, type PackageFormInput } from './package-form'
import { packageDetailOf, type PackageDto } from './packages-http-dto'
import { createRequest, updateRequest } from './packages-write-dto'

/* Luật xếp của kiện từ máy chủ, qua form, tới thân gửi: vắng là giữ, null là không giới hạn, 0 là không đặt gì lên trên. */

const SAVED: PackageDto = {
  id: 1,
  status: 'PENDING',
  packageCode: 'BOX',
  actualLength: 10,
  actualWidth: 10,
  actualHeight: 10,
  actualWeightKg: 1,
  destination: 'Test',
  deliveryRequirementId: 1,
  uprightOnly: true,
  stackable: null,
  fragilityLevel: 3,
  maxTopLoadKg: '10.00',
}

const NEW: PackageFormInput = {
  ...emptyPackageForm(),
  requirementId: '1',
  packageCode: 'BOX',
  length: '10',
  width: '10',
  height: '10',
  weight: '1',
  destination: 'Test',
}

const detailOf = (dto: PackageDto) => {
  const detail = packageDetailOf(dto)
  if (detail === null) throw new Error('kiện của test phải đọc được')
  return detail
}

const parse = (mode: 'create' | 'edit', input: PackageFormInput) =>
  packageFormSchema({ mode, requiresRequirement: true, cargoNotes: true }).parse(input)

const created = (change: Partial<PackageFormInput> = {}) => createRequest(parse('create', { ...NEW, ...change }))

/** Mở form sửa của kiện đang lưu, đổi đúng các ô nêu ra rồi gửi. */
function edited(saved: PackageDto, change: Partial<PackageFormInput>) {
  const detail = detailOf(saved)
  const dirty = Object.fromEntries(Object.keys(change).map((field) => [field, true]))
  return updateRequest(packageEditOf(parse('edit', { ...packageFormValues(detail), ...change }), detail.rules, dirty), 12)
}

test('kiện mới: dễ vỡ gửi 3 hoặc 0, tải trên để trống là không giới hạn', () => {
  expect(created()).toMatchObject({ uprightOnly: null, fragilityLevel: 0, maxTopLoadKg: null })
  expect(created({ fragile: true, maxTopLoad: '0' })).toMatchObject({ fragilityLevel: 3, maxTopLoadKg: 0 })
  expect(created()).not.toHaveProperty('clearFields')
})

test('luật form không còn hiện thì không bao giờ gửi', () => {
  for (const body of [created(), edited(SAVED, { note: 'x' })]) {
    for (const field of ['stackable', 'mustLoad', 'priority', 'packingGroup', 'maxLayers', 'topLoadCapacityKgM2', 'fragile']) {
      expect(body).not.toHaveProperty(field)
    }
  }
})

test.each([
  [null, false],
  [0, false],
  [2, false],
  [3, true],
  [5, true],
])('mức dễ vỡ đã lưu %s đọc ra %s', (fragilityLevel, fragile) => {
  expect(packageFormValues(detailOf({ ...SAVED, fragilityLevel }))).toMatchObject({ fragile })
})

test('sửa ô khác thì mức dễ vỡ và tải trên đã lưu giữ nguyên', () => {
  const body = edited({ ...SAVED, fragilityLevel: 5 }, { note: 'Để đứng' })
  expect(body).toMatchObject({ uprightOnly: true, orderId: 12 })
  for (const field of ['fragilityLevel', 'maxTopLoadKg', 'clearFields']) expect(body).not.toHaveProperty(field)
  expect(edited({ ...SAVED, fragilityLevel: 5 }, { fragile: false })).toMatchObject({ fragilityLevel: 0 })
})

test('bỏ trống ô đang có giá trị thì xin máy chủ xoá đúng trường đó', () => {
  expect(edited(SAVED, { uprightOnly: null })).toMatchObject({ clearFields: ['uprightOnly'] })
  expect(edited(SAVED, { maxTopLoad: '' })).toMatchObject({ clearFields: ['maxTopLoadKg'] })
})

test('tải trên 0 là một giá trị, không phải xoá', () => {
  const body = edited(SAVED, { maxTopLoad: '0' })
  expect(body).toMatchObject({ maxTopLoadKg: 0 })
  expect(body).not.toHaveProperty('clearFields')
})

test('kiện cũ "không cho đè lên" đọc là tải trên 0; đặt tải trên khác thì bỏ luật cũ đó', () => {
  const old = { ...SAVED, stackable: false, maxTopLoadKg: 40 }
  expect(packageFormValues(detailOf(old))).toMatchObject({ maxTopLoad: '0' })
  expect(edited(old, { note: 'x' })).not.toHaveProperty('clearFields')
  expect(edited(old, { maxTopLoad: '25' })).toMatchObject({ maxTopLoadKg: 25, clearFields: ['stackable'] })
  expect(edited(old, { maxTopLoad: '' })).toMatchObject({ clearFields: ['maxTopLoadKg', 'stackable'] })
})
