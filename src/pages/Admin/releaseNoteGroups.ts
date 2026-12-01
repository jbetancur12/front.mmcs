import type { ReleaseNote } from 'src/constants/releaseNotes'

/** Fecha local: `new Date('yyyy-MM-dd')` sería UTC y mostraría el día anterior. */
const formatDay = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

export interface ReleaseNoteGroup {
  title: string
  notes: ReleaseNote[]
}

/**
 * Una sección por versión (en el orden de la lista, con las pendientes primero);
 * las anteriores al versionado se agrupan por fecha.
 */
export const groupReleaseNotes = (
  notes: ReleaseNote[],
  dates: Record<string, string>
): ReleaseNoteGroup[] => {
  const titleOf = ({ version, date }: ReleaseNote) => {
    if (version === 'pendiente') return 'Pendientes de versión'
    if (version === 'anterior') return date ? formatDay(date) : 'Anteriores'
    const released = dates[version]
    return released
      ? `Versión ${version} · ${formatDay(released)}`
      : `Versión ${version}`
  }
  const groups = new Map<string, ReleaseNote[]>()
  const pendingFirst = [...notes].sort(
    (a, b) =>
      Number(b.version === 'pendiente') - Number(a.version === 'pendiente')
  )
  pendingFirst.forEach((note) => {
    const title = titleOf(note)
    groups.set(title, [...(groups.get(title) ?? []), note])
  })
  return Array.from(groups, ([title, items]) => ({ title, notes: items }))
}
