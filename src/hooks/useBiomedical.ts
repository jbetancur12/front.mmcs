import { useMutation, useQuery, useQueryClient } from 'react-query'
import { axiosPrivate } from '@utils/api'
import { notify } from 'src/utils/notify'
import { getApiErrorMessage, getBlobApiErrorReason } from 'src/utils/apiError'
import type {
  BiomedicalCatalogImport,
  BiomedicalIssuer,
  BiomedicalOptions,
  BiomedicalQuote,
  BiomedicalQuoteAction,
  BiomedicalQuoteList,
  BiomedicalQuotePayload,
  BiomedicalSequence,
  BiomedicalService,
  BiomedicalTemplate
} from 'src/types/biomedical'
import { BIOMEDICAL_ACTIONS } from 'src/constants/biomedical'

const KEYS = {
  quotes: 'biomedical-quotes',
  quote: 'biomedical-quote',
  options: 'biomedical-options',
  services: 'biomedical-services'
} as const

const saveBlob = (data: Blob, fileName: string) => {
  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

export interface BiomedicalQuoteFilters {
  page: number
  limit: number
  search?: string
  status?: string
  issuerId?: number
}

export const useBiomedicalQuotes = (filters: BiomedicalQuoteFilters) =>
  useQuery(
    [KEYS.quotes, filters],
    async () =>
      (
        await axiosPrivate.get<BiomedicalQuoteList>('/biomedical/quotes', {
          params: filters
        })
      ).data,
    { keepPreviousData: true }
  )

export const useBiomedicalQuote = (id: string | number | undefined) =>
  useQuery(
    [KEYS.quote, String(id)],
    async () =>
      (await axiosPrivate.get<BiomedicalQuote>(`/biomedical/quotes/${id}`))
        .data,
    // El editor carga el formulario una vez: una recarga en segundo plano no debe pisar lo escrito
    { enabled: Boolean(id), refetchOnWindowFocus: false }
  )

export const useBiomedicalOptions = (includeInactive = false) =>
  useQuery(
    [KEYS.options, includeInactive],
    async () =>
      (
        await axiosPrivate.get<BiomedicalOptions>('/biomedical/options', {
          params: includeInactive ? { includeInactive: true } : undefined
        })
      ).data,
    { refetchOnWindowFocus: false }
  )

export const useBiomedicalServices = (includeInactive = false) =>
  useQuery(
    [KEYS.services, includeInactive],
    async () =>
      (
        await axiosPrivate.get<BiomedicalService[]>('/biomedical/services', {
          params: includeInactive ? { includeInactive: true } : undefined
        })
      ).data
  )

/** Guardar en el servidor con el aviso de éxito o el motivo del error. */
const useSave = <TInput, TResult>(
  request: (input: TInput) => Promise<TResult>,
  {
    success,
    failure,
    invalidate,
    onSaved
  }: {
    success: string | ((input: TInput) => string)
    failure: string
    invalidate: string[]
    onSaved?: (result: TResult) => void
  }
) => {
  const queryClient = useQueryClient()
  return useMutation(request, {
    onSuccess: (result, input) => {
      invalidate.forEach((key) => queryClient.invalidateQueries(key))
      notify.success(typeof success === 'function' ? success(input) : success)
      onSaved?.(result)
    },
    onError: (error) => {
      notify.error(getApiErrorMessage(error, failure))
    }
  })
}

/**
 * Guarda la cotización y, con `send`, la marca como enviada. Si el envío falla la cotización ya quedó
 * guardada: se avisa y se sigue con el borrador, para no crearla dos veces.
 */
export const useSaveBiomedicalQuote = (
  id: string | undefined,
  onSaved: (quote: BiomedicalQuote) => void
) => {
  const queryClient = useQueryClient()
  return useMutation(
    async ({
      payload,
      send
    }: {
      payload: BiomedicalQuotePayload
      send: boolean
    }) => {
      const { data: saved } = id
        ? await axiosPrivate.put<BiomedicalQuote>(
            `/biomedical/quotes/${id}`,
            payload
          )
        : await axiosPrivate.post<BiomedicalQuote>(
            '/biomedical/quotes',
            payload
          )
      if (!send) return { quote: saved, sendError: null }
      try {
        const { data: sent } = await axiosPrivate.post<BiomedicalQuote>(
          `/biomedical/quotes/${saved.id}/actions/send`,
          {}
        )
        return { quote: sent, sendError: null }
      } catch (sendError) {
        return { quote: saved, sendError }
      }
    },
    {
      onSuccess: ({ quote, sendError }, { send }) => {
        queryClient.invalidateQueries(KEYS.quotes)
        queryClient.invalidateQueries(KEYS.options)
        queryClient.setQueryData([KEYS.quote, String(quote.id)], quote)
        if (sendError) {
          notify.error(
            getApiErrorMessage(
              sendError,
              'Se guardó como borrador, pero no se pudo marcar como enviada.'
            )
          )
        } else if (send) {
          notify.success('Cotización guardada y marcada como enviada')
        } else {
          notify.success(id ? 'Cotización guardada' : 'Cotización creada')
        }
        onSaved(quote)
      },
      onError: (error) => {
        notify.error(
          getApiErrorMessage(error, 'No se pudo guardar la cotización')
        )
      }
    }
  )
}

export interface BiomedicalActionInput {
  action: BiomedicalQuoteAction
  channel?: string
  reference?: string
  notes?: string
}

export const useBiomedicalQuoteAction = (
  id: number | string,
  onDone: () => void
) =>
  useSave(
    async ({ action, ...body }: BiomedicalActionInput) =>
      (
        await axiosPrivate.post<BiomedicalQuote>(
          `/biomedical/quotes/${id}/actions/${action}`,
          body
        )
      ).data,
    {
      success: ({ action }) => BIOMEDICAL_ACTIONS[action].success,
      failure: 'No se pudo cambiar el estado',
      invalidate: [KEYS.quotes, KEYS.quote],
      onSaved: onDone
    }
  )

export const useDuplicateBiomedicalQuote = (
  onCreated: (quote: BiomedicalQuote) => void
) =>
  useSave(
    async (id: number) =>
      (
        await axiosPrivate.post<BiomedicalQuote>(
          `/biomedical/quotes/${id}/duplicate`
        )
      ).data,
    {
      success: 'Cotización duplicada',
      failure: 'No se pudo duplicar la cotización',
      invalidate: [KEYS.quotes, KEYS.options],
      onSaved: onCreated
    }
  )

export const useDownloadBiomedicalPdf = () =>
  useMutation(
    async ({ id, quoteCode }: { id: number; quoteCode: string }) => {
      const { data } = await axiosPrivate.get<Blob>(
        `/biomedical/quotes/${id}/pdf`,
        { responseType: 'blob' }
      )
      saveBlob(data, `${quoteCode}.pdf`)
    },
    {
      onError: async (error) => {
        const reason = await getBlobApiErrorReason(error)
        notify.error(
          reason
            ? `No se pudo generar el PDF: ${reason}`
            : 'No se pudo generar el PDF'
        )
      }
    }
  )

export type BiomedicalServiceInput = Omit<BiomedicalService, 'id'> & {
  id?: number
}

export const useSaveBiomedicalService = (
  onSaved?: (service: BiomedicalService) => void
) =>
  useSave(
    async ({ id, ...body }: BiomedicalServiceInput) =>
      (id
        ? await axiosPrivate.put<BiomedicalService>(
            `/biomedical/services/${id}`,
            body
          )
        : await axiosPrivate.post<BiomedicalService>(
            '/biomedical/services',
            body
          )
      ).data,
    {
      success: 'Servicio guardado',
      failure: 'No se pudo guardar el servicio',
      invalidate: [KEYS.services],
      onSaved
    }
  )

export const useBiomedicalDocumentFile = (
  quoteId: number,
  documentId: number
) =>
  useQuery(
    ['biomedical-document', quoteId, documentId],
    async () =>
      (
        await axiosPrivate.get<Blob>(
          `/biomedical/quotes/${quoteId}/documents/${documentId}/file`,
          { responseType: 'blob' }
        )
      ).data,
    { refetchOnWindowFocus: false, cacheTime: 0 }
  )

/** El servidor responde con la cotización actualizada (archivos e historial). */
export const useUploadBiomedicalDocument = (
  quoteId: number,
  onDone: () => void
) => {
  const queryClient = useQueryClient()
  return useSave(
    async ({ file, notes }: { file: File; notes: string }) => {
      const body = new FormData()
      body.append('file', file)
      body.append('type', 'work_order')
      body.append('notes', notes)
      return (
        await axiosPrivate.post<BiomedicalQuote>(
          `/biomedical/quotes/${quoteId}/documents`,
          body,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        )
      ).data
    },
    {
      success: 'Archivo subido',
      failure: 'No se pudo subir el archivo',
      invalidate: [],
      onSaved: (quote) => {
        queryClient.setQueryData([KEYS.quote, String(quoteId)], quote)
        onDone()
      }
    }
  )
}

export const useDeleteBiomedicalDocument = (
  quoteId: number,
  onDone: () => void
) => {
  const queryClient = useQueryClient()
  return useSave(
    async (documentId: number) =>
      (
        await axiosPrivate.delete<BiomedicalQuote>(
          `/biomedical/quotes/${quoteId}/documents/${documentId}`
        )
      ).data,
    {
      success: 'Archivo quitado',
      failure: 'No se pudo quitar el archivo',
      invalidate: [],
      onSaved: (quote) => {
        queryClient.setQueryData([KEYS.quote, String(quoteId)], quote)
        onDone()
      }
    }
  )
}

export const useDownloadBiomedicalCatalog = () =>
  useMutation(
    async () => {
      const { data } = await axiosPrivate.get<Blob>(
        '/biomedical/services/excel',
        { responseType: 'blob' }
      )
      saveBlob(data, 'catalogo-mantenimiento-biomedico.xlsx')
    },
    {
      onError: async (error) => {
        const reason = await getBlobApiErrorReason(error)
        notify.error(
          reason
            ? `No se pudo descargar el catálogo: ${reason}`
            : 'No se pudo descargar el catálogo'
        )
      }
    }
  )

/** Con `apply` en falso solo revisa el archivo; en verdadero lo guarda. */
export const useImportBiomedicalCatalog = () => {
  const queryClient = useQueryClient()
  return useMutation(
    async ({ file, apply }: { file: File; apply: boolean }) => {
      const body = new FormData()
      body.append('file', file)
      const { data } = await axiosPrivate.post<BiomedicalCatalogImport>(
        '/biomedical/services/excel',
        body,
        {
          params: apply ? { apply: true } : undefined,
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      )
      return data
    },
    {
      onSuccess: (result) => {
        if (!result.applied) return
        queryClient.invalidateQueries(KEYS.services)
        notify.success('Catálogo actualizado')
      },
      onError: (error) => {
        notify.error(getApiErrorMessage(error, 'No se pudo cargar el Excel.'))
      }
    }
  )
}

export const useSaveBiomedicalIssuer = (onSaved: () => void) =>
  useSave(
    async ({ id, ...body }: Partial<BiomedicalIssuer> & { id: number }) =>
      (await axiosPrivate.put(`/biomedical/config/issuers/${id}`, body)).data,
    {
      success: 'Empresa guardada',
      failure: 'No se pudo guardar la empresa',
      invalidate: [KEYS.options],
      onSaved
    }
  )

export type BiomedicalTemplateInput = Omit<BiomedicalTemplate, 'id'> & {
  id?: number
}

export const useSaveBiomedicalTemplate = (onSaved: () => void) =>
  useSave(
    async ({ id, ...body }: BiomedicalTemplateInput) =>
      (id
        ? await axiosPrivate.put(`/biomedical/config/templates/${id}`, body)
        : await axiosPrivate.post('/biomedical/config/templates', body)
      ).data,
    {
      success: 'Plantilla guardada',
      failure: 'No se pudo guardar la plantilla',
      invalidate: [KEYS.options],
      onSaved
    }
  )

export const useSaveBiomedicalSequence = () =>
  useSave(
    async (body: { nextQuoteNumber: number; quotePrefix: string }) =>
      (
        await axiosPrivate.put<BiomedicalSequence>(
          '/biomedical/config/sequence',
          body
        )
      ).data,
    {
      success: 'Consecutivo guardado',
      failure: 'No se pudo guardar el consecutivo',
      invalidate: [KEYS.options]
    }
  )
