import { fireEvent, render, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { renderApp } from '@/test/render'

import { ListWindowStatus, useListWindow } from './ListPager'

type Row = { id: string; done: boolean }
const rows = (count: number, done: ReadonlySet<number> = new Set()): Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: `K-${index + 1}`, done: done.has(index + 1) }))
const FOLLOW = { keyOf: (row: Row) => row.id, stateOf: (row: Row) => String(row.done) }

function List({ initial, follow = false }: { initial: Row[]; follow?: boolean }) {
  const [items, setItems] = useState(initial)
  const window = useListWindow(items, follow ? FOLLOW : undefined)
  return (
    <View>
      {window.items.map((row) => (
        <Text key={row.id}>{row.id}</Text>
      ))}
      <ListWindowStatus window={window} />
      <Pressable accessibilityRole="button" onPress={() => setItems(rows(15))}>
        <Text>Bớt</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setItems(rows(23, new Set([17])))}>
        <Text>Dỡ K-17</Text>
      </Pressable>
    </View>
  )
}

test('lúc mở hiện 10 kiện; lướt / chạm thì thêm 10, kéo lên vẫn thấy kiện trước', async () => {
  await renderApp(<List initial={rows(23)} />)
  expect(screen.getByText('K-10')).toBeOnTheScreen()
  expect(screen.queryByText('K-11')).toBeNull()
  expect(screen.getByText('Đã hiện 10 / 23')).toBeOnTheScreen()
  expect(screen.getByText('Lướt xuống để xem 10 kiện tiếp')).toBeOnTheScreen()

  await fireEvent.press(screen.getByRole('button', { name: 'Danh sách kiện' }))
  expect(screen.getByText('K-11')).toBeOnTheScreen()
  expect(screen.getByText('K-20')).toBeOnTheScreen()
  expect(screen.getByText('K-10')).toBeOnTheScreen()
  expect(screen.queryByText('K-21')).toBeNull()
  expect(screen.getByText('Đã hiện 20 / 23')).toBeOnTheScreen()

  await fireEvent.press(screen.getByRole('button', { name: 'Danh sách kiện' }))
  expect(screen.getByText('K-23')).toBeOnTheScreen()
  expect(screen.getByText('Đã hiện 23 / 23')).toBeOnTheScreen()
  expect(screen.queryByText('Lướt xuống để xem 10 kiện tiếp')).toBeNull()
})

test('một cửa sổ thì không có câu đếm', async () => {
  await renderApp(<List initial={rows(10)} />)
  expect(screen.queryByRole('button', { name: 'Danh sách kiện' })).toBeNull()
})

test('danh sách ngắn lại thì cửa sổ kẹp theo số kiện còn lại', async () => {
  await renderApp(<List initial={rows(23)} />)
  await fireEvent.press(screen.getByRole('button', { name: 'Danh sách kiện' }))
  await fireEvent.press(screen.getByRole('button', { name: 'Danh sách kiện' }))
  await fireEvent.press(screen.getByRole('button', { name: 'Bớt' }))
  expect(screen.getByText('Đã hiện 15 / 15')).toBeOnTheScreen()
  expect(screen.getByText('K-15')).toBeOnTheScreen()
})

test('một dòng vừa đổi trạng thái kéo cửa sổ tới dòng đó', async () => {
  await renderApp(<List initial={rows(23)} follow />)
  await fireEvent.press(screen.getByRole('button', { name: 'Dỡ K-17' }))
  expect(screen.getByText('K-17')).toBeOnTheScreen()
  expect(screen.getByText('Đã hiện 20 / 23')).toBeOnTheScreen()
})

test('không có providers thì vẫn cắt cửa sổ được (thuần hook)', async () => {
  function Bare() {
    const window = useListWindow(rows(12))
    return <Text>{`${window.shown}/${window.total}`}</Text>
  }
  await render(<Bare />)
  expect(screen.getByText('10/12')).toBeOnTheScreen()
})
