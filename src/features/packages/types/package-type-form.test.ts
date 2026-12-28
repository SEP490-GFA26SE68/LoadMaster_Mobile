import { emptyPackageTypeForm, packageTypeFormSchema, packageTypeFormValues, type PackageTypeFormInput, type PackageTypeFormOptions } from './package-type-form'

/* Luật form loại kiện. */

const SERVER: PackageTypeFormOptions = {
  capabilities: { codes: true, rotationAxes: true, wholeCentimetres: true },
  savedMaxStackWeightKg: null,
}
const MOCK: PackageTypeFormOptions = {
  capabilities: { codes: false, rotationAxes: false, wholeCentimetres: false },
  savedMaxStackWeightKg: null,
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
    fragile: false,
    rotationAllowed: true,
    axes: { x: true, y: true, z: true },
  })
})

test('mã loại để trống được', () => {
  expect(packageTypeFormSchema(SERVER).parse({ ...INPUT, code: ' ' })).toMatchObject({ code: null })
})

test('tải trên để trống là không giới hạn (null), 0 là không đặt gì lên trên', () => {
  expect(packageTypeFormSchema(SERVER).parse({ ...INPUT, maxStackWeight: ' ' })).toMatchObject({ maxStackWeightKg: null })
  expect(packageTypeFormSchema(SERVER).parse({ ...INPUT, maxStackWeight: '0' })).toMatchObject({ maxStackWeightKg: 0 })
})

test('bỏ trống tải trên đã lưu thì xoá số đó; đổi số, giữ số, chưa có số thì không xoá gì', () => {
  const saved = { ...SERVER, savedMaxStackWeightKg: 40 }
  expect(packageTypeFormSchema(saved).parse({ ...INPUT, maxStackWeight: '' })).toMatchObject({ maxStackWeightKg: null, clearFields: ['maxStackingWeightKg'] })
  expect(packageTypeFormSchema({ ...SERVER, savedMaxStackWeightKg: 0 }).parse({ ...INPUT, maxStackWeight: '' })).toHaveProperty('clearFields')
  for (const [options, maxStackWeight] of [[saved, '40'], [saved, '0'], [SERVER, '']] as const)
    expect(packageTypeFormSchema(options).parse({ ...INPUT, maxStackWeight })).not.toHaveProperty('clearFields')
})

test('nguồn không có mã loại, trục xoay thì hai trường đó là null dù form còn chữ', () => {
  expect(packageTypeFormSchema(MOCK).parse(INPUT)).toMatchObject({ code: null, axes: null })
  expect(errorsOf({ ...INPUT, code: 'x'.repeat(60) }, MOCK)).toEqual({})
})

test('từng trục xoay đi theo form, kể cả khi đang không cho xoay', () => {
  const values = packageTypeFormSchema(SERVER).parse({ ...INPUT, rotationAllowed: false, rotateX: false, rotateY: true, rotateZ: false })
  expect(values).toMatchObject({ rotationAllowed: false, axes: { x: false, y: true, z: false } })
})

test('ô bắt buộc để trống thì báo đúng ô', () => {
  expect(errorsOf(emptyPackageTypeForm())).toEqual({
    name: 'nameRequired',
    length: 'dimensionInvalid',
    width: 'dimensionInvalid',
    height: 'dimensionInvalid',
    weight: 'weightInvalid',
  })
})

test('kích thước và khối lượng phải lớn hơn 0; tải trên 0 là số hợp lệ', () => {
  expect(errorsOf({ ...INPUT, length: '0', weight: '0', maxStackWeight: '0' })).toEqual({ length: 'dimensionInvalid', weight: 'weightInvalid' })
})

test('máy chủ chỉ nhận số cm nguyên; kho mẫu nhận số lẻ', () => {
  expect(errorsOf({ ...INPUT, height: '50,5' })).toEqual({ height: 'dimensionWhole' })
  expect(packageTypeFormSchema(SERVER).parse({ ...INPUT, height: '50,0' }).heightCm).toBe(50)
  expect(packageTypeFormSchema(MOCK).parse({ ...INPUT, height: '50,5' }).heightCm).toBe(50.5)
})

test('tên, mã quá dài và tải trên không phải số thì báo', () => {
  expect(errorsOf({ ...INPUT, name: 'a'.repeat(151), code: 'a'.repeat(51), maxStackWeight: '-1' })).toEqual({
    name: 'nameTooLong',
    code: 'codeTooLong',
    maxStackWeight: 'stackWeightInvalid',
  })
})

test.each([null, 0, 40])('form sửa mở với dữ liệu đang lưu (tải trên %p) và lưu lại đúng như cũ', (maxStackWeightKg) => {
  const item = {
    id: '5',
    code: 'BOX-L',
    name: 'Thùng lớn',
    lengthCm: 60,
    widthCm: 40,
    heightCm: 50,
    weightKg: 18.5,
    maxStackWeightKg,
    fragile: true,
    rotationAllowed: true,
    axes: { x: false, y: false, z: true },
  }
  const { id, ...fields } = item
  expect(id).toBe('5')
  expect(packageTypeFormSchema({ ...SERVER, savedMaxStackWeightKg: maxStackWeightKg }).parse(packageTypeFormValues(item))).toEqual(fields)
})
