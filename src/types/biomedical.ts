export type BiomedicalQuoteStatus =
  | 'draft'
  | 'sent'
  | 'approved'
  | 'rejected'
  | 'cancelled'

export type BiomedicalQuoteAction =
  | 'send'
  | 'approve'
  | 'reject'
  | 'request_changes'
  | 'cancel'

export type BiomedicalServiceKind =
  | 'preventive'
  | 'corrective'
  | 'document'
  | 'other'

export type BiomedicalDiscountType = 'percentage' | 'amount'

export type BiomedicalTermKey =
  | 'comments'
  | 'generalConditions'
  | 'labConditions'
  | 'onSiteConditions'
  | 'paymentConditions'
  | 'deliveryConditions'
  | 'methods'
  | 'capacity'

export type BiomedicalTerms = Partial<Record<BiomedicalTermKey, string>>

export interface BiomedicalIssuerData {
  name: string
  legalName: string
  nit: string | null
  address: string | null
  city: string | null
  phone: string | null
  email: string | null
  documentCode: string | null
  documentVersion: string | null
  documentDate: string | null
  bankAccount: string | null
  paymentEmail: string | null
}

export interface BiomedicalIssuer extends BiomedicalIssuerData {
  id: number
  key: string
  isDefault: boolean
}

export interface BiomedicalConditions {
  validityDays: number | null
  paymentMethod: string | null
  equipmentDeliveryTime: string | null
  certificateDeliveryTime: string | null
}

export interface BiomedicalTemplate extends BiomedicalConditions {
  id: number
  issuerId: number
  name: string
  terms: BiomedicalTerms
  isDefault: boolean
  isActive: boolean
}

export interface BiomedicalSequence {
  initialized: boolean
  quotePrefix: string
  nextQuoteNumber: number | null
  quotePreview: string | null
  updatedByName: string | null
}

export interface BiomedicalOptions {
  issuers: BiomedicalIssuer[]
  templates: BiomedicalTemplate[]
  sequence: BiomedicalSequence
}

export interface BiomedicalService {
  id: number
  name: string
  equipmentType: string | null
  kind: BiomedicalServiceKind
  defaultUnitPrice: string | number
  defaultTaxRate: string | number
  isActive: boolean
}

export interface BiomedicalCustomerSnapshot {
  name: string | null
  identification: string | null
  address: string | null
  city: string | null
  department: string | null
  phone: string | null
  email: string | null
}

export interface BiomedicalQuoteItem {
  serviceId: number | null
  description: string
  visits: number
  quantity: number
  unitPrice: string | number
  taxRate: string | number
  subtotal: string | number
}

export interface BiomedicalQuoteEvent {
  id: number
  type: string
  toStatus: BiomedicalQuoteStatus | null
  revision: number
  channel: string | null
  reference: string | null
  notes: string | null
  userName: string | null
  createdAt: string
}

export interface BiomedicalDocument {
  id: number
  type: 'work_order'
  fileName: string
  mimeType: string
  size: number
  notes: string | null
  uploadedByName: string | null
  createdAt: string
}

export interface BiomedicalQuoteSummary {
  id: number
  quoteCode: string
  revision: number
  status: BiomedicalQuoteStatus
  issuerId: number
  issuerSnapshot: BiomedicalIssuerData
  customerSnapshot: BiomedicalCustomerSnapshot
  customerSite: string | null
  quoteDate: string
  validityDays: number | null
  grandTotal: string
  preparedByName: string | null
}

export interface BiomedicalQuote
  extends BiomedicalQuoteSummary,
    BiomedicalConditions {
  templateId: number | null
  customerId: number | null
  discountType: BiomedicalDiscountType | null
  discountValue: string
  subtotal: string
  discountTotal: string
  taxTotal: string
  terms: BiomedicalTerms
  preparedByRole: string | null
  internalNotes: string | null
  items: BiomedicalQuoteItem[]
  events: BiomedicalQuoteEvent[]
  documents: BiomedicalDocument[]
}

export interface BiomedicalQuoteList {
  data: BiomedicalQuoteSummary[]
  pagination: { page: number; limit: number; total: number }
  statusCounts: Record<BiomedicalQuoteStatus, number>
}

export interface BiomedicalQuotePayload extends BiomedicalConditions {
  issuerId: number
  templateId: number | null
  customerId: number
  customerSite: string
  customer: BiomedicalCustomerSnapshot
  quoteDate: string
  discountType: BiomedicalDiscountType | null
  discountValue: number
  terms: BiomedicalTerms
  preparedByName: string
  preparedByRole: string
  internalNotes: string
  items: Array<Omit<BiomedicalQuoteItem, 'subtotal'>>
}

export interface BiomedicalCatalogImport {
  applied: boolean
  unchanged: number
  errors: Array<{ row: number; message: string }>
  create: Array<{ row: number; name: string; price: number }>
  update: Array<{
    row: number
    name: string
    previousPrice: number
    price: number
    fields: string[]
  }>
}
