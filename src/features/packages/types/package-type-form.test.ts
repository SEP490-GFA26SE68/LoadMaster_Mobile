import { emptyPackageTypeForm, packageTypeFormSchema, packageTypeFormValues, type PackageTypeFormInput, type PackageTypeFormOptions } from './package-type-form'

/* Luật form loại kiện. */

const SERVER: PackageTypeFormOptions = {
  capabilities: { codes: true, rotationAxes: true, topLoadCapacity: true, wholeCentimetres: true },
  savedTopLoadCapacity: null,
}
const MOCK: PackageTypeFormOptions = {
  capabilities: { codes: false, rotationAxes: false, topLoadCapacity: false, wholeCentimetres: false },
  savedTopLoadCapacity: null,
}

const INPUT: PackageTypeFormInput = {
  ...emptyPackageTypeForm(),
  code: ' box-l ',
  name: ' Thùng lớn ',
  length: '60',
  width: '40',
  height: '50',
  weight: '18,5',
  maxStackWeight: '40',
  topLoadCapacity: '300',
}

const errorsOf = (input: PackageTypeFormInput, options = SERVER) => {
  const result = packageTypeFormSchema(options).safeParse(input)
  return result.success ? {} : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]))
}

test('form đủ thành trường của loại kiện: bỏ khoảng trắng, dấu phẩy là dấu thập phân', () => {
  expect(packageTypeFormSchema(SERVER).parse(INPUT)).toEqual({
    code: 'box-l',
    name: 'Thùng lớn',
    lengthCm: 60,
    widthCm: 40,
    heightCm: 50,
    weightKg: 18.5,
    maxStackWeightKg: 40,
    topLoadCapacityKgM2: 300,
    fragile: false,
    rotationAllowed: true,
    axes: { x: true, y: true, z: true },
  })
})

test('mã loại và sức chịu nén để trống được', () => {
  expect(packageTypeFormSchema(SERVER).parse({ ...INPUT, code: ' ', topLoadCapacity: '' })).toMatchObject({ code: null, topLoadCapacityKgM2: null })
})

test('nguồn không có mã loại, trục xoay, sức chịu nén thì ba trường đó là null dù form còn chữ', () => {
  expect(packageTypeFormSchema(MOCK).parse(INPUT)).toMatchObject({ code: null, topLoadCapacityKgM2: null, axes: null })
  expect(errorsOf({ ...INPUT, code: 'x'.repeat(60), topLoadCapacity: 'abc' }, MOCK)).toEqual({})
})

test('từng trục xoay đi theo form, kể cả khi đang không cho xoay', () => {
  const values = packageTypeFormSchema(SERVER).parse({ ...INPUT, rotationAllowed: false, rotateX: false, rotateY: true, rotateZ: false })
  expect(values).toMatchObject({ rotationAllowed: false, axes: { x: false, y: true, z: false } })
})

test('ô bắt buộc để trống thì báo đúng ô', () => {
  expect(errorsOf({ ...emptyPackageTypeForm(), maxStackWeight: '' })).toEqual({
    name: 'nameRequired',
    length: 'dimensionInvalid',
    width: 'dimensionInvalid',
    height: 'dimensionInvalid',
    weight: 'weightInvalid',
    maxStackWeight: 'stackWeightInvalid',
  })
})

test('kích thước và khối lượng phải lớn hơn 0; tải đè lên 0 là không xếp chồng', () => {
  expect(errorsOf({ ...INPUT, length: '0', weight: '0', maxStackWeight: '0' })).toEqual({ length: 'dimensionInvalid', weight: 'weightInvalid' })
})

test('máy chủ chỉ nhận số cm nguyên; kho mẫu nhận số lẻ', () => {
  expect(errorsOf({ ...INPUT, height: '50,5' })).toEqual({ height: 'dimensionWhole' })
  expect(packageTypeFormSchema(SERVER).parse({ ...INPUT, height: '50,0' }).heightCm).toBe(50)
  expect(packageTypeFormSchema(MOCK).parse({ ...INPUT, height: '50,5' }).heightCm).toBe(50.5)
})

test('tên, mã quá dài và sức chịu nén không phải số thì báo', () => {
  expect(errorsOf({ ...INPUT, name: 'a'.repeat(151), code: 'a'.repeat(51), topLoadCapacity: '-1' })).toEqual({
    name: 'nameTooLong',
    code: 'codeTooLong',
    topLoadCapacity: 'topLoadInvalid',
  })
})

test('sức chịu nén đã lưu không xoá được, đổi số thì được', () => {
  const options = { ...SERVER, savedTopLoadCapacity: 300 }
  expect(errorsOf({ ...INPUT, topLoadCapacity: ' ' }, options)).toEqual({ topLoadCapacity: 'topLoadKept' })
  expect(packageTypeFormSchema(options).parse({ ...INPUT, topLoadCapacity: '250' }).topLoadCapacityKgM2).toBe(250)
})

test('form sửa mở với dữ liệu đang lưu và lưu lại đúng như cũ', () => {
  const item = {
    id: '5',
    code: 'BOX-L',
    name: 'Thùng lớn',
    lengthCm: 60,
    widthCm: 40,
    heightCm: 50,
    weightKg: 18.5,
    maxStackWeightKg: 0,
    topLoadCapacityKgM2: 300,
    fragile: true,
    rotationAllowed: true,
    axes: { x: false, y: false, z: true },
  }
  const { id, ...fields } = item
  expect(id).toBe('5')
  expect(packageTypeFormSchema({ ...SERVER, savedTopLoadCapacity: 300 }).parse(packageTypeFormValues(item))).toEqual(fields)
})
