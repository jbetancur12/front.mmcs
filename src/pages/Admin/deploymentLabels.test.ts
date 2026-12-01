import { describe, expect, it } from 'vitest'
import { groupCommits, releaseName } from './deploymentLabels'

const commit = (hash: string, subject: string) => ({
  hash,
  subject,
  date: '2026-11-28T10:00:00-05:00'
})

describe('groupCommits', () => {
  it('separa novedades, arreglos y lo demás, con el módulo aparte', () => {
    const groups = groupCommits([
      commit('a', 'fix(calibracion): responder 404'),
      commit('b', 'feat: firma del cliente'),
      commit('c', 'ajuste sin tipo')
    ])
    expect(groups.map((group) => group.title)).toEqual([
      'Novedades',
      'Arreglos',
      'Otros cambios'
    ])
    expect(groups[1].entries[0]).toEqual({
      hash: 'a',
      scope: 'calibracion',
      text: 'responder 404'
    })
    expect(groups[2].entries[0].text).toBe('ajuste sin tipo')
  })

  it('no deja grupos vacíos', () => {
    expect(groupCommits([commit('a', 'docs: guía')])).toHaveLength(1)
    expect(groupCommits([])).toEqual([])
  })
})

describe('releaseName', () => {
  it('une la fecha local y el commit corto', () => {
    expect(
      releaseName(new Date(2026, 10, 5, 12).toISOString(), 'ec4fc4e7aaaa')
    ).toBe('2026.11.05 · ec4fc4e')
  })
})
