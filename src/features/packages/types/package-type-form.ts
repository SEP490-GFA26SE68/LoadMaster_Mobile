import { z } from 'zod'

import { decimalText, parseDecimal } from '@/lib/decimal-input'

import type { PackageTypeFields, PackageTypeItem, PackageTypesCapabilities } from './package-types-model'

export const PACKAGE_TYPE_FORM_ERRORS = [
  'nameRequired',
  'nameTooLong',
  'codeTooLong',
  'dimensionInvalid',
  'dimensionWhole',
  'weightInvalid',
  'stackWeightInvalid',
  'topLoadInvalid',
  'topLoadKept',
] as const
export type PackageTypeFormError = (typeof PACKAGE_TYPE_FORM_ERRORS)[number]

/** Độ dài của máy chủ. */
const CODE_MAX = 50
const NAME_MAX = 150
/** Cột số của máy chủ: tám chữ số, tối đa hai chữ số thập phân. */
const DECIMAL = /^\d{1,8}(\.\d{1,2})?$/

const inputSchema = z.object({
  code: z.string(),
  name: z.string(),
  length: z.string(),
  width: z.string(),
  height: z.string(),
  weight: z.string(),
  maxStackWeight: z.string(),
  topLoadCapacity: z.string(),
  fragile: z.boolean(),
  rotationAllowed: z.boolean(),
  rotateX: z.boolean(),
  rotateY: z.boolean(),
  rotateZ: z.boolean(),
})

export type PackageTypeFormInput = z.input<typeof inputSchema>

export type PackageTypeFormOptions = {
  readonly capabilities: PackageTypesCapabilities
  /** Sức chịu nén đang lưu của loại: máy chủ không xoá được số này. */
  readonly savedTopLoadCapacity: number | null
}

type AddIssue = (path: keyof PackageTypeFormInput, message: PackageTypeFormError) => void

/** Form thêm, sửa loại kiện (như form của máy chủ ở web); trường nguồn không có thì bỏ, mã lỗi là message. */
export function packageTypeFormSchema({ capabilities, savedTopLoadCapacity }: PackageTypeFormOptions) {
  return inputSchema.transform((input, ctx): PackageTypeFields => {
    const issue: AddIssue = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message })
    const dimension = (path: 'length' | 'width' | 'height') => {
      const value = parseDecimal(input[path], DECIMAL) ?? 0
      if (value <= 0) issue(path, 'dimensionInvalid')
      else if (capabilities.wholeCentimetres && !Number.isInteger(value)) issue(path, 'dimensionWhole')
      return value
    }
    const name = input.name.trim()
    const code = capabilities.codes ? input.code.trim() : ''
    const weightKg = parseDecimal(input.weight, DECIMAL) ?? 0
    const maxStackWeightKg = parseDecimal(input.maxStackWeight, DECIMAL)

    if (name === '') issue('name', 'nameRequired')
    else if (name.length > NAME_MAX) issue('name', 'nameTooLong')
    if (code.length > CODE_MAX) issue('code', 'codeTooLong')
    if (weightKg <= 0) issue('weight', 'weightInvalid')
    if (maxStackWeightKg === null) issue('maxStackWeight', 'stackWeightInvalid')

    return {
      code: code === '' ? null : code,
      name,
      lengthCm: dimension('length'),
      widthCm: dimension('width'),
      heightCm: dimension('height'),
      weightKg,
      maxStackWeightKg: maxStackWeightKg ?? 0,
      topLoadCapacityKgM2: capabilities.topLoadCapacity ? readTopLoad(input.topLoadCapacity, savedTopLoadCapacity, issue) : null,
      fragile: input.fragile,
      rotationAllowed: input.rotationAllowed,
      axes: capabilities.rotationAxes ? { x: input.rotateX, y: input.rotateY, z: input.rotateZ } : null,
    }
  })
}

function readTopLoad(text: string, saved: number | null, issue: AddIssue): number | null {
  if (text.trim() === '') {
    if (saved !== null) issue('topLoadCapacity', 'topLoadKept')
    return null
  }
  const value = parseDecimal(text, DECIMAL)
  if (value === null) issue('topLoadCapacity', 'topLoadInvalid')
  return value
}

export const isPackageTypeFormError = (code: string | undefined): code is PackageTypeFormError =>
  PACKAGE_TYPE_FORM_ERRORS.some((item) => item === code)

export function emptyPackageTypeForm(): PackageTypeFormInput {
  return {
    code: '',
    name: '',
    length: '',
    width: '',
    height: '',
    weight: '',
    maxStackWeight: '',
    topLoadCapacity: '',
    fragile: false,
    rotationAllowed: true,
    rotateX: true,
    rotateY: true,
    rotateZ: true,
  }
}

/** Form sửa mở với dữ liệu đang lưu. */
export function packageTypeFormValues(item: PackageTypeItem): PackageTypeFormInput {
  return {
    code: item.code ?? '',
    name: item.name,
    length: decimalText(item.lengthCm),
    width: decimalText(item.widthCm),
    height: decimalText(item.heightCm),
    weight: decimalText(item.weightKg),
    maxStackWeight: decimalText(item.maxStackWeightKg),
    topLoadCapacity: decimalText(item.topLoadCapacityKgM2),
    fragile: item.fragile,
    rotationAllowed: item.rotationAllowed,
    rotateX: item.axes?.x ?? true,
    rotateY: item.axes?.y ?? true,
    rotateZ: item.axes?.z ?? true,
  }
}
