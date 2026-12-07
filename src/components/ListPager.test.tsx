import { fireEvent, render, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { renderApp } from '@/test/render'

import { ListPager, usePageSlice } from './ListPager'

type Row = { id: string; done: boolean }
const rows = (count: number, done: ReadonlySet<number> = new Set()): Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: `K-${index + 1}`, done: done.has(index + 1) }))
const FOLLOW = { keyOf: (row: Row) => row.id, stateOf: (row: Row) => String(row.done) }

function List({ initial, follow = false }: { initial: Row[]; follow?: boolean }) {
  const [items, setItems] = useState(initial)
  const slice = usePageSlice(items, follow ? FOLLOW : undefined)
  return (
    <View>
      {slice.items.map((row) => (
        <Text key={row.id}>{row.id}</Text>
      ))}
      <ListPager slice={slice} onPage={slice.setPage} />
      <Pressable accessibilityRole="button" onPress={() => setItems(rows(15))}>
        <Text>Bớt</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setItems(rows(23, new Set([17])))}>
        <Text>Dỡ K-17</Text>
      </Pressable>
    </View>
  )
}

test('10 kiện một trang, hai nút chuyển trang và câu trang', async () => {
  await renderApp(<List initial={rows(23)} />)
  expect(screen.getByText('K-10')).toBeOnTheScreen()
  expect(screen.queryByText('K-11')).toBeNull()
  expect(screen.getByText('Trang 1 / 3 · kiện 1–10 / 23')).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'Trang trước' })).toBeDisabled()

  await fireEvent.press(screen.getByRole('button', { name: 'Trang sau' }))
  await fireEvent.press(screen.getByRole('button', { name: 'Trang sau' }))
  expect(screen.getByText('K-23')).toBeOnTheScreen()
  expect(screen.getByText('Trang 3 / 3 · kiện 21–23 / 23')).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'Trang sau' })).toBeDisabled()
})

test('một trang thì không có thanh chuyển trang', async () => {
  await renderApp(<List initial={rows(10)} />)
  expect(screen.queryByRole('button', { name: 'Trang sau' })).toBeNull()
})

test('danh sách ngắn lại thì trang kẹp về trang cuối còn lại', async () => {
  await renderApp(<List initial={rows(23)} />)
  await fireEvent.press(screen.getByRole('button', { name: 'Trang sau' }))
  await fireEvent.press(screen.getByRole('button', { name: 'Trang sau' }))
  await fireEvent.press(screen.getByRole('button', { name: 'Bớt' }))
  expect(screen.getByText('Trang 2 / 2 · kiện 11–15 / 15')).toBeOnTheScreen()
})

test('một dòng vừa đổi trạng thái kéo danh sách về trang của nó', async () => {
  await renderApp(<List initial={rows(23)} follow />)
  await fireEvent.press(screen.getByRole('button', { name: 'Dỡ K-17' }))
  expect(screen.getByText('K-17')).toBeOnTheScreen()
  expect(screen.getByText('Trang 2 / 3 · kiện 11–20 / 23')).toBeOnTheScreen()
})

test('không có providers thì vẫn chia trang được (thuần hook)', async () => {
  // usePageSlice không cần provider nào: kiểm riêng phần chia trang không vẽ thanh
  function Bare() {
    const slice = usePageSlice(rows(12))
    return <Text>{`${slice.from}-${slice.to}/${slice.total}`}</Text>
  }
  await render(<Bare />)
  expect(screen.getByText('1-10/12')).toBeOnTheScreen()
})
