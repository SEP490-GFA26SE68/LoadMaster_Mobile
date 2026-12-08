import { z } from 'zod'

import { HANDLING_CLASSES } from '@/domain/models'
import { decimalText, parseDecimal } from '@/lib/decimal-input'

import { MAX_NEW_PACKAGES, type NewPackages, type PackageDetail, type PackageRules, type PackageSize } from './packages-model'

export const PACKAGE_FORM_ERRORS = [
  'requirementRequired',
  'codeRequired',
  'codeTooLong',
  'nameTooLong',
  'quantityInvalid',
  'dimensionInvalid',
  'weightInvalid',
  'destinationRequired',
  'destinationTooLong',
  'topLoadInvalid',
  'topLoadKept',
] as const
export type PackageFormError = (typeof PACKAGE_FORM_ERRORS)[number]

/** Độ dài của máy chủ. */
const CODE_MAX = 100
const NAME_MAX = 150
const DESTINATION_MAX = 255
/** Cột số của máy chủ: tám chữ số, tối đa hai chữ số thập phân. */
const DECIMAL = /^\d{1,8}(\.\d{1,2})?$/
const QUANTITY = /^\d{1,4}$/

const inputSchema = z.object({
  requirementId: z.string().nullable(),
  packageCode: z.string(),
  name: z.string(),
  quantity: z.string(),
  typeId: z.string().nullable(),
  length: z.string(),
  width: z.string(),
  height: z.string(),
  weight: z.string(),
  handlingClass: z.enum(HANDLING_CLASSES),
  destination: z.string(),
  note: z.string(),
  uprightOnly: z.boolean().nullable(),
  stackable: z.boolean().nullable(),
  mustLoad: z.boolean().nullable(),
  maxTopLoad: z.string(),
})

export type PackageFormInput = z.input<typeof inputSchema>

export type PackageFormOptions = {
  readonly mode: 'create' | 'edit'
  readonly requiresRequirement: boolean
  readonly cargoNotes: boolean
  /** Tải trên đang lưu của kiện (tương thích caller cũ). */
  readonly savedTopLoadKg: number | null
}

const positive = (text: string): number | null => {
  const value = parseDecimal(text, DECIMAL)
  return value !== null && value > 0 ? value : null
}

const orNull = (text: string) => (text.trim() === '' ? null : text.trim())

/** Form thêm, sửa kiện (như form của Kho kiện ở web, bớt các luật xếp ít dùng); mã lỗi là message. */
export function packageFormSchema({ mode, requiresRequirement, cargoNotes }: PackageFormOptions) {
  return inputSchema.transform((input, ctx): NewPackages => {
    const issue: AddIssue = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message })
    const creating = mode === 'create'
    const packageCode = input.packageCode.trim()
    const destination = input.destination.trim()
    const name = cargoNotes ? orNull(input.name) : null
    const weightKg = positive(input.weight)
    const quantity = creating ? parseDecimal(input.quantity, QUANTITY, MAX_NEW_PACKAGES) : 1

    if (creating && requiresRequirement && input.requirementId === null) issue('requirementId', 'requirementRequired')
    if (packageCode === '') issue('packageCode', 'codeRequired')
    else if (packageCode.length > CODE_MAX) issue('packageCode', 'codeTooLong')
    if ((name ?? '').length > NAME_MAX) issue('name', 'nameTooLong')
    if (quantity === null || quantity === 0) issue('quantity', 'quantityInvalid')
    if (weightKg === null) issue('weight', 'weightInvalid')
    if (destination === '') issue('destination', 'destinationRequired')
    else if (destination.length > DESTINATION_MAX) issue('destination', 'destinationTooLong')

    return {
      requirementId: input.requirementId,
      packageCode,
      name,
      quantity: quantity ?? 0,
      typeId: input.typeId,
      size: input.typeId === null ? readSize(input, issue) : null,
      weightKg: weightKg ?? 0,
      handlingClass: input.handlingClass,
      destination,
      note: cargoNotes ? orNull(input.note) : null,
      rules: cargoNotes ? readRules(input, issue) : null,
    }
  })
}

type AddIssue = (path: keyof PackageFormInput, message: PackageFormError) => void

function readSize(input: PackageFormInput, issue: AddIssue): PackageSize {
  const read = (path: 'length' | 'width' | 'height') => {
    const value = positive(input[path])
    if (value === null) issue(path, 'dimensionInvalid')
    return value ?? 0
  }
  return { lengthCm: read('length'), widthCm: read('width'), heightCm: read('height') }
}

function readRules(input: PackageFormInput, issue: AddIssue): PackageRules {
  const { uprightOnly, stackable, mustLoad } = input
  const empty = input.maxTopLoad.trim() === ''
  const maxTopLoadKg = empty ? null : parseDecimal(input.maxTopLoad, DECIMAL)
  if (!empty && maxTopLoadKg === null) issue('maxTopLoad', 'topLoadInvalid')
  return { uprightOnly, stackable, mustLoad, maxTopLoadKg }
}

export const isPackageFormError = (code: string | undefined): code is PackageFormError => PACKAGE_FORM_ERRORS.some((item) => item === code)

export function emptyPackageForm(): PackageFormInput {
  return {
    requirementId: null,
    packageCode: '',
    name: '',
    quantity: '1',
    typeId: null,
    length: '',
    width: '',
    height: '',
    weight: '',
    handlingClass: 'STANDARD',
    destination: '',
    note: '',
    uprightOnly: null,
    stackable: null,
    mustLoad: null,
    maxTopLoad: '',
  }
}

/** Form sửa mở với dữ liệu đang lưu. */
export function packageFormValues(detail: PackageDetail): PackageFormInput {
  return {
    requirementId: detail.requirementId,
    packageCode: detail.packageCode,
    name: detail.name ?? '',
    quantity: '1',
    typeId: detail.typeId,
    length: decimalText(detail.lengthCm),
    width: decimalText(detail.widthCm),
    height: decimalText(detail.heightCm),
    weight: decimalText(detail.weightKg),
    handlingClass: detail.handlingClass,
    destination: detail.destination,
    note: detail.note ?? '',
    uprightOnly: detail.rules?.uprightOnly ?? null,
    stackable: detail.rules?.stackable ?? null,
    mustLoad: detail.rules?.mustLoad ?? null,
    maxTopLoad: decimalText(detail.rules?.maxTopLoadKg),
  }
}

/** Only a deliberate edit from a saved value to unset requests clearing. */
export function packageClearFields(input: PackageFormInput, saved: PackageFormInput,
  dirty: Partial<Record<keyof PackageFormInput, boolean>>) {
  const fields: ('uprightOnly' | 'stackable' | 'mustLoad' | 'maxTopLoadKg')[] = []
  for (const field of ['uprightOnly', 'stackable', 'mustLoad'] as const) {
    if (dirty[field] && saved[field] !== null && input[field] === null) fields.push(field)
  }
  if (dirty.maxTopLoad && saved.maxTopLoad.trim() !== '' && input.maxTopLoad.trim() === '') fields.push('maxTopLoadKg')
  return fields
}
