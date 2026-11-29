import { commandScript, parseEmbedEvent, type EmbedCommand } from './embed-bridge'
import { embedHtml } from './embed-html'
import { EMBED_CSS, EMBED_JS } from './position-embed.generated'

const command: EmbedCommand = {
  kind: 'render',
  locale: 'vi',
  mode: 'loading',
  source: { kind: 'server', session: { tripId: 7, placements: [] } },
  currentId: '12',
  leftOutIds: [],
  selectedId: null,
}

const argumentOf = (script: string) => JSON.parse(script.slice('window.__lmEmbed('.length, -');true;'.length))

test('embedHtml inlines the bundle without network', () => {
  const html = embedHtml('Đang mở khung 3D…')

  expect(html).toContain(EMBED_JS)
  expect(html).toContain(EMBED_CSS)
  expect(html).toContain('<div id="root"></div>')
  expect(html).toMatch(/<meta name="viewport" content="[^"]*width=device-width/)
  expect(html).not.toMatch(/https?:\/\//)
  expect(html.indexOf('<div id="root"></div>')).toBeLessThan(html.indexOf(EMBED_JS))
})

test('embedHtml writes the opening line as text, never as markup', () => {
  const html = embedHtml('<img src=x onerror=alert(1)> & "x"')

  expect(html).not.toContain('<img')
  expect(html).toContain('&#x3c;img src=x onerror=alert(1)&#x3e; &#x26; &#x22;x&#x22;')
})

test('commandScript calls the embed entry', () => {
  const script = commandScript(command)

  expect(script.startsWith('window.__lmEmbed(')).toBe(true)
  expect(script.endsWith(');true;')).toBe(true)
  expect(argumentOf(script)).toEqual(command)
})

test('commandScript keeps a closing script tag inside the data harmless', () => {
  const script = commandScript({ ...command, source: { kind: 'server', session: { note: '</script><b>' } } })

  expect(script).not.toContain('</script>')
  expect(argumentOf(script).source.session.note).toBe('</script><b>')
})

test('parseEmbedEvent reads the four events and ignores junk', () => {
  expect(parseEmbedEvent('{"kind":"ready"}')).toEqual({ kind: 'ready' })
  expect(parseEmbedEvent('{"kind":"shown"}')).toEqual({ kind: 'shown' })
  expect(parseEmbedEvent('{"kind":"select","id":"12"}')).toEqual({ kind: 'select', id: '12' })
  expect(parseEmbedEvent('{"kind":"select","id":null}')).toEqual({ kind: 'select', id: null })
  for (const reason of ['webgl', 'context-lost', 'scene', 'error'] as const) {
    expect(parseEmbedEvent(JSON.stringify({ kind: 'unavailable', reason }))).toEqual({ kind: 'unavailable', reason })
  }

  expect(parseEmbedEvent('{kind:')).toBeNull()
  expect(parseEmbedEvent('null')).toBeNull()
  expect(parseEmbedEvent('"ready"')).toBeNull()
  expect(parseEmbedEvent('{"kind":"exploded"}')).toBeNull()
  expect(parseEmbedEvent('{"kind":"unavailable","reason":"tired"}')).toBeNull()
  expect(parseEmbedEvent('{"kind":"select"}')).toBeNull()
  expect(parseEmbedEvent('{"kind":"select","id":12}')).toBeNull()
})
