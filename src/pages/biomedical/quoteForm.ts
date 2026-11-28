import type {
  BiomedicalConditions,
  BiomedicalCustomerSnapshot,
  BiomedicalDiscountType,
  BiomedicalQuote,
  BiomedicalQuotePayload,
  BiomedicalTemplate,
  BiomedicalTerms
} from 'src/types/biomedical'
import { BIOMEDICAL_DEFAULT_TAX_RATE } from 'src/constants/biomedical'
import type { QuoteRequirement } from 'src/Components/Common/Quote/quoteWorkspace'

/** Los números van como texto mientras se escriben */
export interface ItemRow {
  key: number
  serviceId: number | null
  description: string
  visits: string
  quantity: string
  unitPrice: string
  taxRate: string
}

export interface QuoteForm {
  issuerId: number
  templateId: number | null
  customerId: number | null
  customerSite: string
  customer: BiomedicalCustomerSnapshot
  quoteDate: string
  validityDays: string
  paymentMethod: string
  equipmentDeliveryTime: string
  certificateDeliveryTime: string
  discountType: BiomedicalDiscountType | null
  discountValue: string
  terms: BiomedicalTerms
  preparedByName: string
  preparedByRole: string
  internalNotes: string
  items: ItemRow[]
}

export const EMPTY_CUSTOMER: BiomedicalCustomerSnapshot = {
  name: '',
  identification: '',
  address: '',
  city: '',
  department: '',
  phone: '',
  email: ''
}

let nextRowKey = 1

export const newItemRow = (values: Partial<ItemRow> = {}): ItemRow => ({
  serviceId: null,
  description: '',
  visits: '1',
  quantity: '1',
  unitPrice: '',
  taxRate: String(BIOMEDICAL_DEFAULT_TAX_RATE),
  ...values,
  key: nextRowKey++
})

type TemplateFields = Pick<
  QuoteForm,
  | 'templateId'
  | 'terms'
  | 'validityDays'
  | 'paymentMethod'
  | 'equipmentDeliveryTime'
  | 'certificateDeliveryTime'
>

const conditionFields = (source: BiomedicalConditions) => ({
  validityDays: source.validityDays ? String(source.validityDays) : '',
  paymentMethod: source.paymentMethod ?? '',
  equipmentDeliveryTime: source.equipmentDeliveryTime ?? '',
  certificateDeliveryTime: source.certificateDeliveryTime ?? ''
})

/** Lo que una plantilla pone en la cotización (vacío si la empresa no tiene) */
export const fromTemplate = (
  template: BiomedicalTemplate | undefined
): TemplateFields => ({
  templateId: template?.id ?? null,
  terms: { ...(template?.terms ?? {}) },
  ...conditionFields(
    template ?? {
      validityDays: null,
      paymentMethod: null,
      equipmentDeliveryTime: null,
      certificateDeliveryTime: null
    }
  )
})

export const todayLocal = () => {
  const now = new Date()
  const two = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

export const emptyForm = (
  issuerId: number,
  template: BiomedicalTemplate | undefined
): QuoteForm => ({
  issuerId,
  customerId: null,
  customerSite: '',
  customer: EMPTY_CUSTOMER,
  quoteDate: todayLocal(),
  discountType: null,
  discountValue: '',
  preparedByName: '',
  preparedByRole: '',
  internalNotes: '',
  items: [newItemRow()],
  ...fromTemplate(template)
})

export const formFromQuote = (quote: BiomedicalQuote): QuoteForm => ({
  issuerId: quote.issuerId,
  templateId: quote.templateId,
  customerId: quote.customerId,
  customerSite: quote.customerSite ?? '',
  customer: Object.fromEntries(
    Object.keys(EMPTY_CUSTOMER).map((key) => [
      key,
      quote.customerSnapshot[key as keyof BiomedicalCustomerSnapshot] ?? ''
    ])
  ) as unknown as BiomedicalCustomerSnapshot,
  quoteDate: quote.quoteDate,
  ...conditionFields(quote),
  discountType: quote.discountType,
  discountValue: quote.discountType ? String(Number(quote.discountValue)) : '',
  terms: { ...quote.terms },
  preparedByName: quote.preparedByName ?? '',
  preparedByRole: quote.preparedByRole ?? '',
  internalNotes: quote.internalNotes ?? '',
  items: quote.items.map((item) =>
    newItemRow({
      serviceId: item.serviceId,
      description: item.description,
      visits: String(item.visits),
      quantity: String(item.quantity),
      unitPrice: String(Number(item.unitPrice)),
      taxRate: String(Number(item.taxRate))
    })
  )
})

/** Pasos del editor, en orden */
export const QUOTE_STEPS = {
  customer: 0,
  items: 1,
  conditions: 2,
  terms: 3
} as const

const itemProblem = (row: ItemRow): string | null => {
  if (!row.description.trim()) return 'falta la descripción'
  if (!(Number(row.visits) >= 1)) return 'faltan las visitas'
  if (!(Number(row.quantity) >= 1)) return 'falta la cantidad'
  if (row.unitPrice === '') return 'falta el precio'
  return null
}

/** Lo que falta para guardar el borrador (`forDraft`) o para enviarla */
export const quoteRequirements = (
  form: QuoteForm,
  grandTotal: number
): QuoteRequirement[] => {
  const missing: QuoteRequirement[] = []
  if (!form.customerId) {
    missing.push({
      key: 'customer',
      label: 'Elegir el cliente',
      section: QUOTE_STEPS.customer,
      forDraft: true
    })
  }
  form.items.forEach((row, index) => {
    const problem = itemProblem(row)
    if (!problem) return
    missing.push({
      key: `item-${row.key}`,
      label: `Ítem ${index + 1}: ${problem}`,
      section: QUOTE_STEPS.items,
      forDraft: true
    })
  })
  if (!form.items.length || grandTotal <= 0) {
    missing.push({
      key: 'total',
      label: 'Agregar al menos un ítem con valor',
      section: QUOTE_STEPS.items,
      forDraft: false
    })
  }
  return missing
}

export const toPayload = (form: QuoteForm): BiomedicalQuotePayload => ({
  issuerId: form.issuerId,
  templateId: form.templateId,
  customerId: form.customerId as number,
  customerSite: form.customerSite,
  customer: form.customer,
  quoteDate: form.quoteDate,
  validityDays: form.validityDays ? Number(form.validityDays) : null,
  paymentMethod: form.paymentMethod,
  equipmentDeliveryTime: form.equipmentDeliveryTime,
  certificateDeliveryTime: form.certificateDeliveryTime,
  discountType: Number(form.discountValue) > 0 ? form.discountType : null,
  discountValue: form.discountType ? Number(form.discountValue) || 0 : 0,
  terms: form.terms,
  preparedByName: form.preparedByName,
  preparedByRole: form.preparedByRole,
  internalNotes: form.internalNotes,
  items: form.items.map((row) => ({
    serviceId: row.serviceId,
    description: row.description.trim(),
    visits: Number(row.visits),
    quantity: Number(row.quantity),
    unitPrice: Number(row.unitPrice),
    taxRate: Number(row.taxRate)
  }))
})
