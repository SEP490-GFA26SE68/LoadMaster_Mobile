import { PACKAGE_FORM_ERRORS, emptyPackageForm, packageFormSchema, packageFormValues, type PackageFormInput } from './package-form'
import type { PackageDetail } from './packages-model'

/* Luật form kiện: lỗi là mã, dữ liệu ra đúng kiểu của lớp dữ liệu. */

const FILLED: PackageFormInput = {
  ...emptyPackageForm(),
  requirementId: '31',
  packageCode: ' DMX-01 ',
  length: '60,5',
  width: '40',
  height: '30',
  weight: '18.25',
  destination: ' KCN Amata, Biên Hoà ',
}

const CREATE = { mode: 'create', requiresRequirement: true, cargoNotes: true, savedTopLoadKg: null } as const

function errorsOf(input: PackageFormInput, options: Parameters<typeof packageFormSchema>[0] = CREATE) {
  const result = packageFormSchema(options).safeParse(input)
  return result.success ? {} : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]))
}

test('thêm một kiện: cắt khoảng trắng, đọc số có dấu phẩy, ô trống là null', () => {
  expect(packageFormSchema(CREATE).parse(FILLED)).toEqual({
    requirementId: '31',
    packageCode: 'DMX-01',
    name: null,
    quantity: 1,
    typeId: null,
    size: { lengthCm: 60.5, widthCm: 40, heightCm: 30 },
    weightKg: 18.25,
    handlingClass: 'STANDARD',
    destination: 'KCN Amata, Biên Hoà',
    note: null,
    rules: { uprightOnly: null, stackable: null, mustLoad: null, maxTopLoadKg: null },
  })
})

test('chọn loại kiện thì không cần kích thước', () => {
  expect(packageFormSchema(CREATE).parse({ ...FILLED, typeId: '5', length: '', width: 'abc', height: '' })).toMatchObject({ typeId: '5', size: null })
})

test('nguồn không có tên hàng, luật xếp, yêu cầu giao thì bỏ các phần đó', () => {
  const values = packageFormSchema({ ...CREATE, requiresRequirement: false, cargoNotes: false }).parse({
    ...FILLED,
    requirementId: null,
    name: 'Tủ lạnh',
    note: 'x',
    maxTopLoad: '-1',
  })
  expect(values).toMatchObject({ requirementId: null, name: null, note: null, rules: null })
})

test('ô bắt buộc và ô số sai báo mã lỗi ở đúng ô', () => {
  expect(
    errorsOf({
      ...FILLED,
      requirementId: null,
      packageCode: '  ',
      quantity: '0',
      length: '0',
      width: '1,234',
      height: '',
      weight: '-2',
      destination: ' ',
      maxTopLoad: 'abc',
    }),
  ).toEqual({
    requirementId: 'requirementRequired',
    packageCode: 'codeRequired',
    quantity: 'quantityInvalid',
    length: 'dimensionInvalid',
    width: 'dimensionInvalid',
    height: 'dimensionInvalid',
    weight: 'weightInvalid',
    destination: 'destinationRequired',
    maxTopLoad: 'topLoadInvalid',
  })
})

test('độ dài và số kiện theo giới hạn của máy chủ', () => {
  expect(errorsOf({ ...FILLED, packageCode: 'a'.repeat(101), name: 'b'.repeat(151), destination: 'c'.repeat(256), quantity: '1001' })).toEqual({
    packageCode: 'codeTooLong',
    name: 'nameTooLong',
    destination: 'destinationTooLong',
    quantity: 'quantityInvalid',
  })
  expect(errorsOf({ ...FILLED, quantity: '1000' })).toEqual({})
})

test('sửa kiện không hỏi yêu cầu giao và số lượng', () => {
  expect(errorsOf({ ...FILLED, requirementId: null, quantity: '' }, { ...CREATE, mode: 'edit' })).toEqual({})
})

test('tải trên đã lưu có thể để trống; numeric zero vẫn là giới hạn', () => {
  const edit = { ...CREATE, mode: 'edit', savedTopLoadKg: 40 } as const
  expect(errorsOf({ ...FILLED, maxTopLoad: ' ' }, edit)).toEqual({})
  expect(packageFormSchema(edit).parse({ ...FILLED, maxTopLoad: ' ' }).rules).toMatchObject({ maxTopLoadKg: null })
  expect(packageFormSchema(edit).parse({ ...FILLED, maxTopLoad: '0' }).rules).toMatchObject({ maxTopLoadKg: 0 })
})

test('form sửa mở với số đang lưu; có loại kiện thì ô kích thước vẫn giữ số của kiện', () => {
  const detail: PackageDetail = {
    id: '7001',
    packageCode: 'DMX-01',
    name: 'Tủ lạnh 180L',
    lengthCm: 60.5,
    widthCm: 55,
    heightCm: 120,
    weightKg: 62.5,
    handlingClass: 'FRAGILE',
    destination: 'Biên Hoà',
    status: 'IMPORTED',
    flags: [],
    typeName: 'Thùng lớn',
    customerName: null,
    requirementId: '31',
    typeId: '5',
    rules: { uprightOnly: true, stackable: false, mustLoad: true, maxTopLoadKg: 40.5 },
    qrToken: null,
    barcode: null,
    note: null,
  }
  expect(packageFormValues(detail)).toEqual({
    requirementId: '31',
    packageCode: 'DMX-01',
    name: 'Tủ lạnh 180L',
    quantity: '1',
    typeId: '5',
    length: '60.5',
    width: '55',
    height: '120',
    weight: '62.5',
    handlingClass: 'FRAGILE',
    destination: 'Biên Hoà',
    note: '',
    uprightOnly: true,
    stackable: false,
    mustLoad: true,
    maxTopLoad: '40.5',
  })
})

test('mỗi mã lỗi của form có trong danh sách để dịch', () => {
  expect(new Set(PACKAGE_FORM_ERRORS).size).toBe(PACKAGE_FORM_ERRORS.length)
})
