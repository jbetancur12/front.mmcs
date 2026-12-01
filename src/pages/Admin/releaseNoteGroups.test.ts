import { describe, expect, it } from 'vitest'
// @ts-expect-error script de Node sin tipos
import { countPending, stampPending } from '../../../scripts/release-notes.mjs'
import type { ReleaseNote } from 'src/constants/releaseNotes'
import { groupReleaseNotes } from './releaseNoteGroups'

const note = (version: string, title: string, date?: string): ReleaseNote => ({
  version,
  date,
  title,
  kind: 'fix',
  area: 'Equipos',
  detail: ''
})

describe('groupReleaseNotes', () => {
  it('agrupa por versión, con las pendientes primero y las anteriores por fecha', () => {
    const groups = groupReleaseNotes(
      [
        note('1.12.0', 'a'),
        note('pendiente', 'b'),
        note('1.12.0', 'c'),
        note('anterior', 'd', '2026-11-20')
      ],
      { '1.12.0': '2026-11-30' }
    )
    expect(groups.map((group) => group.title)).toEqual([
      'Pendientes de versión',
      'Versión 1.12.0 · 30 de noviembre de 2026',
      '20 de noviembre de 2026'
    ])
    expect(groups[1].notes.map((item) => item.title)).toEqual(['a', 'c'])
  })
})

describe('stampPending', () => {
  const source = [
    'export const RELEASE_DATES: Record<string, string> = {}',
    "{ version: 'pendiente' }, { version: 'anterior' }"
  ].join('\n')

  it('asigna la versión a las pendientes y anota su fecha', () => {
    const result = stampPending(source, '1.12.0', '2026-11-30')
    expect(countPending(result)).toBe(0)
    expect(result).toContain("{\n  '1.12.0': '2026-11-30'\n}")
    expect(result).toContain("{ version: '1.12.0' }, { version: 'anterior' }")
  })

  it('sin pendientes no cambia nada', () => {
    const done = stampPending(source, '1.12.0', '2026-11-30')
    expect(stampPending(done, '1.13.0', '2026-12-01')).toBe(done)
  })

  it('agrega la siguiente fecha encima de las anteriores, sin coma final', () => {
    const first = stampPending(source, '1.12.0', '2026-11-30')
    const second = stampPending(
      [first, "{ version: 'pendiente' }"].join('\n'),
      '1.13.0',
      '2026-12-05'
    )
    expect(second).toContain(
      ['{', "  '1.13.0': '2026-12-05',", "  '1.12.0': '2026-11-30'", '}'].join(
        '\n'
      )
    )
  })
})
