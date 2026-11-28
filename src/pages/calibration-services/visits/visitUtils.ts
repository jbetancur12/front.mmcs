import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  CalibrationVisit,
  DeliveryMethod,
  VisitCertificate,
  VisitClock,
  VisitClockState
} from '../../../types/calibrationVisit'

export type ChipColor = 'default' | 'success' | 'warning' | 'error' | 'info'

export const CLOCK_META: Record<
  VisitClockState,
  { label: string; color: ChipColor }
> = {
  not_started: { label: 'Sin empezar', color: 'default' },
  on_time: { label: 'En tiempo', color: 'info' },
  due_soon: { label: 'Por vencer', color: 'warning' },
  overdue: { label: 'Vencido', color: 'error' },
  paused: { label: 'En pausa', color: 'default' },
  done_on_time: { label: 'Cumplido a tiempo', color: 'success' },
  done_late: { label: 'Cumplido tarde', color: 'warning' },
  waiting_payment: { label: 'Esperando pago', color: 'default' }
}

export const VISIT_STATUS_LABEL: Record<CalibrationVisit['status'], string> = {
  scheduled: 'Programada',
  executed: 'Ejecutada',
  cancelled: 'Cancelada'
}

/** `yyyy-MM-dd` a "3 nov" sin pasar por la zona horaria. */
export const formatDay = (day?: string | null, pattern = 'd MMM') =>
  day ? format(parseISO(day.slice(0, 10)), pattern, { locale: es }) : '—'

export const formatRange = (startDate: string, endDate: string) =>
  startDate === endDate
    ? formatDay(startDate, 'd MMM yyyy')
    : `${formatDay(startDate)} al ${formatDay(endDate, 'd MMM yyyy')}`

export const todayKey = () => format(new Date(), 'yyyy-MM-dd')

export const clockDetail = (clock: VisitClock) => {
  if (clock.state === 'waiting_payment')
    return 'Sin plazo mientras falte el pago'
  const days = clock.lateBusinessDays
  const late = days
    ? ` · ${days} ${days === 1 ? 'día hábil' : 'días hábiles'} de atraso`
    : ''
  return clock.completedOn
    ? `Cumplido el ${formatDay(clock.completedOn)}${late}`
    : `Vence el ${formatDay(clock.dueDate)}${late}`
}

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  plataforma: 'Plataforma',
  correo: 'Correo',
  whatsapp: 'WhatsApp',
  impreso: 'Impreso'
}

/** Texto del estado de un certificado según su etapa. */
export const certificateStageLabel = (
  certificate: Pick<
    VisitCertificate,
    'clock' | 'deliveredAt' | 'deliveryMethod'
  >
) => {
  const clock = certificate.clock
  if (!clock) return ''
  if (clock.stage === 'payment') return 'Esperando pago'
  if (clock.stage === 'delivered')
    return `Entregado ${formatDay(certificate.deliveredAt)}${certificate.deliveryMethod ? ` · ${DELIVERY_METHOD_LABELS[certificate.deliveryMethod]}` : ''}`
  const stage = {
    review: 'Revisión',
    adjustment: 'Corrección',
    delivery: 'Entrega'
  }[clock.stage]
  return `${stage}: ${CLOCK_META[clock.state].label.toLowerCase()}`
}

/** Certificados cargados por encima de los que pide una visita ya registrada. */
export const extraCertificates = (
  visit: Pick<CalibrationVisit, 'status' | 'quantities'>
) =>
  visit.status === 'executed'
    ? Math.max(
        visit.quantities.uploaded - visit.quantities.expectedCertificates,
        0
      )
    : 0

export const uploadSummary = (visit: Pick<CalibrationVisit, 'quantities'>) => {
  const { uploaded, expectedCertificates } = visit.quantities
  return expectedCertificates
    ? `${uploaded} de ${expectedCertificates} certificados cargados`
    : `${uploaded} certificados cargados`
}
