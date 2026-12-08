import { emptyPackageForm, packageFormSchema, packageFormValues, packageClearFields } from './package-form'
import { packageDetailOf } from './packages-http-dto'
import { createRequest, updateRequest } from './packages-write-dto'
const base = { ...emptyPackageForm(), requirementId: '1', packageCode: 'BOX', length: '10', width: '10', height: '10', weight: '1', destination: 'Test' }
const schema = packageFormSchema({ mode: 'create', requiresRequirement: true, cargoNotes: true, savedTopLoadKg: null })

test.each([null, false, true])('preserves nullable boolean %s through DTO, form and body', value => {
  const detail = packageDetailOf({ id: 1, status: 'PENDING', uprightOnly: value, stackable: value, mustLoad: value, maxTopLoadKg: 0 })!
  expect(detail.rules).toEqual({ uprightOnly: value, stackable: value, mustLoad: value, maxTopLoadKg: 0 })
  expect(packageFormValues(detail)).toMatchObject({ uprightOnly: value, stackable: value, mustLoad: value, maxTopLoad: '0' })
  const body = createRequest(schema.parse({ ...base, uprightOnly: value, stackable: value, mustLoad: value, maxTopLoad: '0' }))
  expect(body).toMatchObject({ uprightOnly: value, stackable: value, mustLoad: value, maxTopLoadKg: 0 })
  expect(body).not.toHaveProperty('clearFields')
})
test('create unset never becomes false', () => {
  expect(createRequest(schema.parse(base))).toMatchObject({ uprightOnly: null, stackable: null, mustLoad: null, maxTopLoadKg: null })
})
test('untouched fields never request clearing', () => {
  const saved = { ...base, uprightOnly: true, stackable: false, mustLoad: true, maxTopLoad: '0' }
  expect(packageClearFields(saved, saved, {})).toEqual([])
  expect(packageClearFields(base, saved, {})).toEqual([])
})
test('each edited supported field explicitly clears and serializes', () => {
  const saved = { ...base, uprightOnly: true, stackable: false, mustLoad: true, maxTopLoad: '0' }
  for (const field of ['uprightOnly', 'stackable', 'mustLoad', 'maxTopLoad'] as const) {
    const input = { ...saved, [field]: field === 'maxTopLoad' ? '' : null }
    const fields = packageClearFields(input, saved, { [field]: true })
    expect(fields).toEqual([field === 'maxTopLoad' ? 'maxTopLoadKg' : field])
    const values = schema.parse(input)
    expect(updateRequest({ ...values, clearFields: fields }, 12)).toMatchObject({ clearFields: fields, orderId: 12 })
  }
})
test('false and numeric zero never clear', () => {
  const saved = { ...base, uprightOnly: true, stackable: true, mustLoad: true, maxTopLoad: '10' }
  const input = { ...saved, uprightOnly: false, stackable: false, mustLoad: false, maxTopLoad: '0' }
  expect(packageClearFields(input, saved, { uprightOnly: true, stackable: true, mustLoad: true, maxTopLoad: true })).toEqual([])
})
