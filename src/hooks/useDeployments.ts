import { useQuery } from 'react-query'
import { axiosPrivate } from 'src/utils/api'

export type DeployApp = 'api' | 'front'

export interface DeployCommit {
  hash: string
  date: string
  subject: string
}

export interface Deployment {
  id: number
  app: DeployApp
  status: 'success' | 'rolled_back'
  /** Solo los del front. */
  version: string | null
  fromCommit: string | null
  toCommit: string
  commits: DeployCommit[]
  commitCount: number
  migrations: string[]
  createdAt: string
}

export interface DeploymentHistory {
  running: { apiCommit: string | null }
  items: Deployment[]
}

/** Commit del front publicado: lo escribe el build en version.json (en local no existe). */
const fetchFrontCommit = async (): Promise<string | null> => {
  try {
    const response = await fetch(`/version.json?_t=${Date.now()}`)
    const data = (await response.json()) as { commit?: string | null }
    return data.commit ?? null
  } catch {
    return null
  }
}

/** Historial de despliegues y qué commit corre ahora (solo lectura, panel de desarrollador). */
export const useDeployments = () =>
  useQuery(
    ['deployments'],
    async () => {
      const [{ data }, frontCommit] = await Promise.all([
        axiosPrivate.get<{ data: DeploymentHistory }>('/deployments'),
        fetchFrontCommit()
      ])
      return { ...data.data, frontCommit }
    },
    { staleTime: 0 }
  )
