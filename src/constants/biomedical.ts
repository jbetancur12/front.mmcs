import type {
  BiomedicalQuoteAction,
  BiomedicalQuoteStatus,
  BiomedicalServiceKind,
  BiomedicalTermKey
} from 'src/types/biomedical'

export const BIOMEDICAL_STATUS: Record<
  BiomedicalQuoteStatus,
  {
    label: string
    color: 'default' | 'info' | 'success' | 'error' | 'warning'
  }
> = {
  draft: { label: 'Borrador', color: 'default' },
  sent: { label: 'Enviada', color: 'info' },
  approved: { label: 'Aprobada', color: 'success' },
  rejected: { label: 'Rechazada', color: 'error' },
  cancelled: { label: 'Anulada', color: 'warning' }
}

/** Mismas reglas del backend (constants/biomedical.constants.js del api) */
export const BIOMEDICAL_ACTIONS: Record<
  BiomedicalQuoteAction,
  {
    label: string
    from: BiomedicalQuoteStatus[]
    help: string
    success: string
  }
> = {
  send: {
    label: 'Marcar como enviada',
    from: ['draft'],
    help: 'Registra que la oferta ya se entregó al cliente. Deja de poder editarse.',
    success: 'Cotización marcada como enviada'
  },
  approve: {
    label: 'Registrar aprobación',
    from: ['sent'],
    help: 'Anota por dónde aprobó el cliente.',
    success: 'Aprobación registrada'
  },
  reject: {
    label: 'Registrar rechazo',
    from: ['sent'],
    help: 'Anota por qué la rechazó el cliente.',
    success: 'Rechazo registrado'
  },
  request_changes: {
    label: 'Pedir cambios',
    from: ['sent', 'rejected'],
    help: 'Vuelve a borrador como una nueva revisión para poder editarla.',
    success: 'La cotización volvió a borrador'
  },
  cancel: {
    label: 'Anular',
    from: ['draft', 'sent', 'approved', 'rejected'],
    help: 'La cotización queda anulada y no se puede reactivar.',
    success: 'Cotización anulada'
  }
}

export const BIOMEDICAL_EVENT_LABELS: Record<string, string> = {
  created: 'Creada',
  updated: 'Editada',
  send: 'Marcada como enviada',
  approve: 'Aprobada por el cliente',
  reject: 'Rechazada por el cliente',
  request_changes: 'Cambios pedidos',
  cancel: 'Anulada',
  document_added: 'Archivo adjuntado',
  document_removed: 'Archivo quitado'
}

export const BIOMEDICAL_CHANNELS = [
  'Correo electrónico',
  'WhatsApp',
  'Llamada telefónica',
  'Orden de compra o contrato',
  'Presencial'
]

export const BIOMEDICAL_SERVICE_KIND_LABELS: Record<
  BiomedicalServiceKind,
  string
> = {
  preventive: 'Preventivo',
  corrective: 'Correctivo',
  document: 'Documental',
  other: 'Otro'
}

export const BIOMEDICAL_TERM_SECTIONS: ReadonlyArray<{
  key: BiomedicalTermKey
  label: string
}> = [
  { key: 'comments', label: 'Comentarios' },
  { key: 'generalConditions', label: 'Condiciones generales' },
  { key: 'labConditions', label: 'Mantenimiento en el laboratorio' },
  { key: 'onSiteConditions', label: 'Mantenimiento en sitio' },
  { key: 'paymentConditions', label: 'Condiciones de pago' },
  { key: 'deliveryConditions', label: 'Condiciones de entrega' },
  { key: 'methods', label: 'Métodos utilizados' },
  { key: 'capacity', label: 'Capacidad y recursos' }
]

export const BIOMEDICAL_PLACEHOLDERS: ReadonlyArray<[string, string]> = [
  ['{{validityDays}}', 'Días de validez'],
  ['{{paymentMethod}}', 'Forma de pago'],
  ['{{equipmentDeliveryTime}}', 'Entrega de equipos'],
  ['{{certificateDeliveryTime}}', 'Entrega de certificados'],
  ['{{bankAccount}}', 'Cuenta bancaria de la empresa'],
  ['{{paymentEmail}}', 'Correo para soportes de pago'],
  ['{{companyName}}', 'Razón social de la empresa'],
  ['{{customerName}}', 'Nombre del cliente']
]

export const BIOMEDICAL_DEFAULT_TAX_RATE = 19
