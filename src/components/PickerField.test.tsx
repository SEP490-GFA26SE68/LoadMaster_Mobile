import { fireEvent, screen } from '@testing-library/react-native'

import { renderApp } from '@/test/render'

import { PickerField, type PickerFieldProps } from './PickerField'

const OPTIONS = [
  { value: '1', label: 'Thùng carton', description: '40 × 30 × 30 cm' },
  { value: '2', label: 'Pallet gỗ' },
  { value: '3', label: 'Bao hạt nhựa' },
]

async function open(props: Partial<PickerFieldProps<string>> = {}) {
  const onChange = jest.fn()
  await renderApp(
    <PickerField label="Loại kiện" placeholder="Chọn loại kiện" options={OPTIONS} value={undefined} onChange={onChange} {...props} />,
  )
  return onChange
}

describe('PickerField', () => {
  test('nút nói nhãn và mục đang chọn; chưa chọn thì nói chữ gợi ý', async () => {
    await open()
    expect(screen.getByRole('button', { name: 'Loại kiện: Chọn loại kiện' })).toBeOnTheScreen()
  })

  test('mở danh sách, chọn một mục thì đóng và báo mục đó', async () => {
    const onChange = await open({ value: '2' })
    await fireEvent.press(screen.getByRole('button', { name: 'Loại kiện: Pallet gỗ' }))
    expect(screen.queryByLabelText('Tìm trong danh sách')).toBeNull()
    expect(screen.getByRole('radio', { name: 'Pallet gỗ' })).toBeChecked()
    await fireEvent.press(screen.getByRole('radio', { name: 'Thùng carton, 40 × 30 × 30 cm' }))
    expect(onChange).toHaveBeenCalledWith('1')
    expect(screen.queryByRole('radio', { name: 'Pallet gỗ' })).toBeNull()
  })

  test('danh sách dài có ô tìm, tìm bỏ dấu; không khớp thì nói ra', async () => {
    await open({ options: [...OPTIONS, ...Array.from({ length: 6 }, (_, index) => ({ value: `x${index}`, label: `Thùng ${index}` }))] })
    await fireEvent.press(screen.getByRole('button', { name: 'Loại kiện: Chọn loại kiện' }))
    await fireEvent.changeText(screen.getByLabelText('Tìm trong danh sách'), 'bao hat')
    expect(screen.getByRole('radio', { name: 'Bao hạt nhựa' })).toBeOnTheScreen()
    expect(screen.queryByRole('radio', { name: 'Pallet gỗ' })).toBeNull()
    await fireEvent.changeText(screen.getByLabelText('Tìm trong danh sách'), 'xyz')
    expect(screen.getByText('Không có mục nào khớp.')).toBeOnTheScreen()
  })

  test('danh sách quá dài chỉ dựng phần đầu kèm câu nói còn bao nhiêu', async () => {
    await open({ options: Array.from({ length: 80 }, (_, index) => ({ value: String(index), label: `Loại ${index}` })) })
    await fireEvent.press(screen.getByRole('button', { name: 'Loại kiện: Chọn loại kiện' }))
    expect(screen.getAllByRole('radio')).toHaveLength(50)
    expect(screen.getByText('Đang hiện 50 trong 80. Gõ để tìm thêm.')).toBeOnTheScreen()
  })

  test('rỗng thì nói lý do, không có ô tìm', async () => {
    await open({ options: [], empty: 'Không có yêu cầu giao nào đang chờ.' })
    await fireEvent.press(screen.getByRole('button', { name: 'Loại kiện: Chọn loại kiện' }))
    expect(screen.getByText('Không có yêu cầu giao nào đang chờ.')).toBeOnTheScreen()
    expect(screen.queryByLabelText('Tìm trong danh sách')).toBeNull()
    await fireEvent.press(screen.getByRole('button', { name: 'Đóng' }))
    expect(screen.queryByText('Không có yêu cầu giao nào đang chờ.')).toBeNull()
  })

  test('đang tải, tải lỗi có nút thử lại; câu lỗi của ô hiện dưới nút', async () => {
    const onRetry = jest.fn()
    await open({ options: undefined, loadError: 'Mất mạng', onRetry, error: 'Chọn yêu cầu giao của kiện.' })
    expect(screen.getByText('Chọn yêu cầu giao của kiện.')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'Loại kiện: Chọn loại kiện' }))
    expect(screen.getByText('Mất mạng')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
