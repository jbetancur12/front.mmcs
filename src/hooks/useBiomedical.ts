import { useMutation, useQuery, useQueryClient } from 'react-query'
import { axiosPrivate } from '@utils/api'
import { notify } from 'src/utils/notify'
import { getApiErrorMessage, getBlobApiErrorReason } from 'src/utils/apiError'
import type {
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

export const useSaveBiomedicalQuote = (
  id: string | undefined,
  onSaved: (quote: BiomedicalQuote) => void
) => {
  const queryClient = useQueryClient()
  return useSave(
    async (payload: BiomedicalQuotePayload) =>
      (id
        ? await axiosPrivate.put<BiomedicalQuote>(
            `/biomedical/quotes/${id}`,
            payload
          )
        : await axiosPrivate.post<BiomedicalQuote>(
            '/biomedical/quotes',
            payload
          )
      ).data,
    {
      success: id ? 'Cotización guardada' : 'Cotización creada',
      failure: 'No se pudo guardar la cotización',
      invalidate: [KEYS.quotes, KEYS.options],
      onSaved: (quote) => {
        queryClient.setQueryData([KEYS.quote, String(quote.id)], quote)
        onSaved(quote)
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
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url
      link.download = `${quoteCode}.pdf`
      link.click()
      URL.revokeObjectURL(url)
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
