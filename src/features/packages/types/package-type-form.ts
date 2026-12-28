import { z } from 'zod'

import { decimalText, parseDecimal } from '@/lib/decimal-input'

import type { PackageTypeChange, PackageTypeItem, PackageTypesCapabilities } from './package-types-model'

export const PACKAGE_TYPE_FORM_ERRORS = [
  'nameRequired',
  'nameTooLong',
  'codeTooLong',
  'dimensionInvalid',
  'dimensionWhole',
  'weightInvalid',
  'stackWeightInvalid',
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
  fragile: z.boolean(),
  rotationAllowed: z.boolean(),
  rotateX: z.boolean(),
  rotateY: z.boolean(),
  rotateZ: z.boolean(),
})

export type PackageTypeFormInput = z.input<typeof inputSchema>

export type PackageTypeFormOptions = {
  readonly capabilities: PackageTypesCapabilities
  /** Tải trên đang lưu của loại; bỏ trống ô khi đang có số là xoá số đó. */
  readonly savedMaxStackWeightKg: number | null
}

/** Form thêm, sửa loại kiện (như form của máy chủ ở web); trường nguồn không có thì bỏ, mã lỗi là message. */
export function packageTypeFormSchema({ capabilities, savedMaxStackWeightKg }: PackageTypeFormOptions) {
  return inputSchema.transform((input, ctx): PackageTypeChange => {
    const issue = (path: keyof PackageTypeFormInput, message: PackageTypeFormError) => ctx.addIssue({ code: 'custom', path: [path], message })
    const dimension = (path: 'length' | 'width' | 'height') => {
      const value = parseDecimal(input[path], DECIMAL) ?? 0
      if (value <= 0) issue(path, 'dimensionInvalid')
      else if (capabilities.wholeCentimetres && !Number.isInteger(value)) issue(path, 'dimensionWhole')
      return value
    }
    const name = input.name.trim()
    const code = capabilities.codes ? input.code.trim() : ''
    const weightKg = parseDecimal(input.weight, DECIMAL) ?? 0
    const stackWeightBlank = input.maxStackWeight.trim() === ''
    const maxStackWeightKg = stackWeightBlank ? null : parseDecimal(input.maxStackWeight, DECIMAL)

    if (name === '') issue('name', 'nameRequired')
    else if (name.length > NAME_MAX) issue('name', 'nameTooLong')
    if (code.length > CODE_MAX) issue('code', 'codeTooLong')
    if (weightKg <= 0) issue('weight', 'weightInvalid')
    if (!stackWeightBlank && maxStackWeightKg === null) issue('maxStackWeight', 'stackWeightInvalid')

    return {
      code: code === '' ? null : code,
      name,
      lengthCm: dimension('length'),
      widthCm: dimension('width'),
      heightCm: dimension('height'),
      weightKg,
      maxStackWeightKg,
      fragile: input.fragile,
      rotationAllowed: input.rotationAllowed,
      axes: capabilities.rotationAxes ? { x: input.rotateX, y: input.rotateY, z: input.rotateZ } : null,
      ...(stackWeightBlank && savedMaxStackWeightKg !== null ? { clearFields: ['maxStackingWeightKg'] as const } : {}),
    }
  })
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
    fragile: item.fragile,
    rotationAllowed: item.rotationAllowed,
    rotateX: item.axes?.x ?? true,
    rotateY: item.axes?.y ?? true,
    rotateZ: item.axes?.z ?? true,
  }
}
