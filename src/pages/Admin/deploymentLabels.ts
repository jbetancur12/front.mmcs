import type { DeployCommit } from 'src/hooks/useDeployments'

export const shortCommit = (hash: string) => hash.slice(0, 7)

/** Nombre del despliegue: fecha local y commit, p. ej. `2026.11.28 · ec4fc4e`. */
export const releaseName = (createdAt: string, commit: string) => {
  const date = new Date(createdAt)
  const two = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}.${two(date.getMonth() + 1)}.${two(date.getDate())} · ${shortCommit(commit)}`
}

export interface ChangeEntry {
  hash: string
  /** Módulo entre paréntesis del commit: `fix(calibracion): …` */
  scope: string | null
  text: string
}

export interface ChangeGroup {
  title: 'Novedades' | 'Arreglos' | 'Otros cambios'
  entries: ChangeEntry[]
}

const CONVENTIONAL = /^(\w+)(?:\(([^)]*)\))?!?:\s*(.+)$/

/** Agrupa los commits por su tipo (`feat`, `fix`, lo demás). Los grupos vacíos no salen. */
export const groupCommits = (commits: DeployCommit[]): ChangeGroup[] => {
  const groups: ChangeGroup[] = [
    { title: 'Novedades', entries: [] },
    { title: 'Arreglos', entries: [] },
    { title: 'Otros cambios', entries: [] }
  ]
  commits.forEach(({ hash, subject }) => {
    const [, type, scope, text] = CONVENTIONAL.exec(subject) ?? []
    const index = type === 'feat' ? 0 : type === 'fix' ? 1 : 2
    groups[index].entries.push({
      hash,
      scope: scope || null,
      text: text ?? subject
    })
  })
  return groups.filter((group) => group.entries.length > 0)
}
