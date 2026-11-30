import { fireEvent, screen } from '@testing-library/react-native'

import { renderApp } from '@/test/render'

import { SwitchRow } from './SwitchRow'

describe('SwitchRow', () => {
  test('cả hàng là một công tắc, chạm thì đảo trạng thái', async () => {
    const onChange = jest.fn()
    await renderApp(<SwitchRow label="Bắt buộc xếp" value={false} onChange={onChange} />)
    const row = screen.getByRole('switch', { name: 'Bắt buộc xếp' })
    expect(row).not.toBeChecked()
    await fireEvent.press(row)
    expect(onChange).toHaveBeenCalledWith(true)
  })

  test('đang khoá thì không đảo được', async () => {
    const onChange = jest.fn()
    await renderApp(<SwitchRow label="Bắt buộc xếp" value onChange={onChange} disabled />)
    const row = screen.getByRole('switch', { name: 'Bắt buộc xếp' })
    expect(row).toBeChecked()
    expect(row).toBeDisabled()
    await fireEvent.press(row)
    expect(onChange).not.toHaveBeenCalled()
  })
})
