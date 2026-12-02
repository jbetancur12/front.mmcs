export type CalibrationServiceStatus =
  | 'draft'
  | 'pending_approval'
  | 'expired'
  | 'rejected'
  | 'approved'
  | 'ods_issued'
  | 'pending_programming'
  | 'scheduled'
  | 'in_execution'
  | 'technically_completed'
  | 'cancelled'
  | 'closed'

export type CalibrationServiceApprovalStatus =
  | 'pending'
  | 'approved'
  | 'rejected'

export type CalibrationServiceCustomerResponseType =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'changes_requested'

export type CalibrationServiceAdjustmentType =
  | 'quantity_less'
  | 'quantity_more'
  | 'extra_item'
  | 'not_received'
  | 'scope_change'

export type CalibrationServiceAdjustmentStatus =
  | 'reported'
  | 'pending_customer_approval'
  | 'approved'
  | 'rejected'
  | 'customer_rejected'
  | 'customer_changes_requested'
  | 'applied_to_cut'

export type CalibrationServiceScopeType = 'general' | 'site'
export type CalibrationServiceSlaIndicatorColor =
  | 'gray'
  | 'green'
  | 'yellow'
  | 'red'
  | 'blue'

export interface CalibrationServiceCutSlaIndicator {
  color: CalibrationServiceSlaIndicatorColor
  label: string
  message: string
  businessDaysElapsed?: number
}

export type CalibrationServiceCutDocumentStatus =
  | 'pending_certificates'
  | 'certificates_partial'
  | 'certificates_ready'
  | 'reviewed'
  | 'sent'

export interface CalibrationServiceCutDocumentControl {
  expectedCertificates: number
  uploadedCertificates: number
  reviewedCertificates: number
  sentCertificates: number
  status: CalibrationServiceCutDocumentStatus
  sendChannel?: string | null
  sentTo?: string | null
  uploadedAt?: string | null
  reviewedAt?: string | null
  sentAt?: string | null
  evidenceDocumentIds?: number[]
  notes?: string | null
}

export type CalibrationServiceOperationalItemStatus =
  | 'pending'
  | 'scheduled'
  | 'in_progress'
  | 'completed'

export type CalibrationServiceDocumentType =
  | 'request_evidence'
  | 'approval_evidence'
  | 'rejection_evidence'
  | 'quote_pdf'
  | 'ods_pdf'
  | 'adjustment_pdf'
  | 'adjustment_summary_pdf'
  | 'adjustment_customer_response_pdf'
  | 'logistics_control_pdf'
  | 'technical_progress_pdf'
  | 'invoice_attachment'
  | 'supporting_attachment'

export type CalibrationServiceCutType = 'partial' | 'final'

export type CalibrationServiceCutStatus =
  | 'draft'
  | 'ready_for_invoicing'
  | 'invoiced'

export type CalibrationServiceEventType =
  | 'service_created'
  | 'service_updated'
  | 'approval_requested'
  | 'service_approved'
  | 'service_rejected'
  | 'adjustment_reported'
  | 'adjustment_reviewed'
  | 'ods_issued'
  | 'document_uploaded'
  | 'certificate_sent'
  | 'scheduled'
  | 'rescheduled'
  | 'reassigned'
  | 'execution_started'
  | 'technically_completed'
  | 'cut_created'
  | 'cut_ready'
  | 'cut_invoiced'
  | 'payment_registered'
  | 'document_control_updated'
  | 'ods_reissued'
  | 'delivery_updated'
  | 'closed'
  | 'cancelled'
  | 'paused'
  | 'resumed'

export interface CalibrationServiceCustomer {
  id: number
  nombre: string
  identificacion?: string | null
  telefono?: string | null
  email?: string | null
  ciudad?: string | null
  departamento?: string | null
  direccion?: string | null
  certificateProfileEnabled?: boolean
  sede?: string[]
  sites?: CalibrationServiceCustomerSite[]
}

export interface CalibrationServiceCustomerSite {
  id?: number
  customerId?: number
  name: string
  address?: string | null
  city?: string | null
  department?: string | null
  country?: string | null
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  notes?: string | null
  isActive?: boolean
}

export interface CalibrationServiceUserSummary {
  id: number
  nombre: string
  email?: string | null
  phone?: string | null
  active?: boolean
}

export interface ProductVariantSummary {
  id: number
  productId: number
  serviceType: string
  medicalPrice?: number | null
  industrialPrice?: number | null
  thirdPartyPrice?: number | null
}

export interface CalibrationServiceProductSummary {
  id: number
  name: string
  intervalText?: string | null
  variants?: ProductVariantSummary[]
}

export interface CalibrationServiceItem {
  id: number
  serviceId: number
  productId?: number | null
  productVariantId?: number | null
  itemName: string
  instrumentName?: string | null
  intervalText?: string | null
  quantity: number
  serviceType?: string | null
  unitPrice: number | string | null
  taxRate: number | string | null
  subtotal: number | string | null
  taxTotal: number | string | null
  total: number | string | null
  notes?: string | null
  sortOrder: number
  otherFields?: Record<string, unknown>
  product?: CalibrationServiceProductSummary | null
  productVariant?: ProductVariantSummary | null
  createdAt?: string
  updatedAt?: string
}

export interface CalibrationServiceMetrologistDetail {
  userId: number
  name: string
  email?: string | null
}

export interface CalibrationServiceOperationsSummary {
  commitmentDate?: string | null
  scheduledDate?: string | null
  scheduledAt?: string | null
  scheduledFor?: string | null
  assignedMetrologistUserIds?: number[] | null
  assignedMetrologists?: CalibrationServiceMetrologistDetail[] | null
  /** @deprecated use assignedMetrologists */
  assignedMetrologistName?: string | null
  /** @deprecated use assignedMetrologists */
  assignedMetrologistEmail?: string | null
  /** @deprecated use assignedMetrologists */
  assignedMetrologistUserId?: number | null
  operationalResponsibleName?: string | null
  operationalResponsibleRole?: string | null
  programmingNotes?: string | null
  startedAt?: string | null
  executionNotes?: string | null
  lastOperationalUpdateAt?: string | null
  lastReprogrammingReason?: string | null
  cancelledAt?: string | null
  cancellationReason?: string | null
  deliveryName?: string | null
  deliveryRole?: string | null
  deliverySignatureData?: string | null
  completionNotes?: string | null
}

export interface CalibrationServicePhysicalTraceabilityEntry {
  id: string
  movementType: 'pickup' | 'delivery'
  occurredAt: string
  contactName: string
  contactRole?: string | null
  location?: string | null
  notes?: string | null
  recordedByUserId?: number | null
  recordedByName?: string | null
}

export type CalibrationServiceLogisticsServiceScope = 'NA' | 'AC'
export type CalibrationServiceLogisticsInspectionValue = 'B' | 'M' | 'NA' | 'SI'

export interface CalibrationServiceLogisticsControlItem {
  rowNumber: number
  serviceItemId?: number | null
  equipmentName: string
  brand?: string | null
  model?: string | null
  serialNumber?: string | null
  assetNumber?: string | null
  location?: string | null
  serviceScope: CalibrationServiceLogisticsServiceScope
  physicalInspectionIn?: CalibrationServiceLogisticsInspectionValue | null
  physicalInspectionOut?: CalibrationServiceLogisticsInspectionValue | null
  operationalInspectionIn?: CalibrationServiceLogisticsInspectionValue | null
  operationalInspectionOut?: CalibrationServiceLogisticsInspectionValue | null
}

export interface CalibrationServiceLogisticsControlSheet {
  intakeDate?: string | null
  deliveryDate?: string | null
  requesterCompanyName?: string | null
  requesterOfferNumber?: string | null
  requesterAddress?: string | null
  requesterPhone?: string | null
  requesterContactName?: string | null
  requesterCity?: string | null
  items: CalibrationServiceLogisticsControlItem[]
  noSerialAuthorization?: boolean | null
  calibrationPointsRequested?: boolean | null
  calibrationPointsDetails?: string | null
  specialCondition?: boolean | null
  specialConditionDetails?: string | null
  calibrationCertificateIncluded?: boolean | null
  stampIncluded?: boolean | null
  observations?: string | null
  receivedTransportCompany?: string | null
  receivedGuide?: string | null
  receivedByMetromedicsName?: string | null
  receivedByMetromedicsRole?: string | null
  deliveredByMetromedicsName?: string | null
  deliveredByMetromedicsRole?: string | null
  sentTransportCompany?: string | null
  sentGuide?: string | null
  deliveredToClientName?: string | null
  deliveredToClientSignature?: string | null
  receivedByClientName?: string | null
  receivedByClientSignature?: string | null
  lastUpdatedAt?: string | null
  lastUpdatedByUserId?: number | null
  lastUpdatedByName?: string | null
}

export interface CalibrationServiceDocument {
  id: number
  serviceId: number
  uploadedByUserId?: number | null
  documentType: CalibrationServiceDocumentType
  title?: string | null
  originalFileName: string
  storedFileName: string
  filePath: string
  fileUrl?: string | null
  fileMimeType?: string | null
  fileSize?: number | null
  storageProvider: string
  bucketName?: string | null
  version: number
  generatedBySystem: boolean
  notes?: string | null
  uploadedAt: string
  otherFields?: Record<string, unknown>
  createdAt?: string
  updatedAt?: string
}

export interface CalibrationServiceCutItem {
  id: number
  cutId: number
  serviceItemId: number
  quantity: number
  otherFields?: Record<string, unknown>
  serviceItem?: CalibrationServiceItem | null
  createdAt?: string
  updatedAt?: string
}

export interface CalibrationServiceCut {
  id: number
  serviceId: number
  cutCode: string
  cutType: CalibrationServiceCutType
  status: CalibrationServiceCutStatus
  releasedAt?: string | null
  readyForInvoicingAt?: string | null
  invoiceReference?: string | null
  invoicedAt?: string | null
  invoiceNotes?: string | null
  invoiceEvidenceDocumentIds?: number[]
  customerHasCredit?: boolean | null
  paymentRegisteredAt?: string | null
  notes?: string | null
  createdByUserId?: number | null
  otherFields?: Record<string, unknown> & {
    documentControl?: CalibrationServiceCutDocumentControl
  }
  slaIndicator?: CalibrationServiceCutSlaIndicator
  createdBy?: CalibrationServiceUserSummary | null
  items?: CalibrationServiceCutItem[]
  createdAt?: string
  updatedAt?: string
}

export interface CalibrationServiceAdjustment {
  /** Etapa del circuito de la novedad y capacidad que la resuelve; las calcula el API. */
  stage?: string | null
  pendingWith?: string | null
  id: number
  serviceId: number
  serviceItemId?: number | null
  changeType: CalibrationServiceAdjustmentType
  status: CalibrationServiceAdjustmentStatus
  itemName: string
  quotedQuantity: number
  actualQuantity: number
  differenceQuantity: number
  description: string
  technicalNotes?: string | null
  requiresCommercialAdjustment: boolean
  commercialNotes?: string | null
  pricingNotes?: string | null
  approvedUnitPrice?: number | string | null
  approvedTaxRate?: number | string | null
  approvedTaxTotal?: number | string | null
  approvedSubtotal?: number | string | null
  approvedTotal?: number | string | null
  reportedAt: string
  reportedByUserId?: number | null
  reviewedAt?: string | null
  reviewedByUserId?: number | null
  otherFields?: Record<string, unknown>
  serviceItem?: CalibrationServiceItem | null
  reportedBy?: CalibrationServiceUserSummary | null
  reviewedBy?: CalibrationServiceUserSummary | null
  createdAt?: string
  updatedAt?: string
}

export interface CalibrationServiceEvent {
  id: number
  serviceId: number
  eventType: CalibrationServiceEventType
  description: string
  oldValue?: string | null
  newValue?: string | null
  performedByUserId?: number | null
  performedByName: string
  performedByType: 'user' | 'system' | 'customer'
  isVisible: boolean
  occurredAt: string
  metadata?: Record<string, unknown>
  createdAt?: string
  updatedAt?: string
}

export interface CalibrationServiceSlaIndicator {
  color: CalibrationServiceSlaIndicatorColor
  label: string
  message: string
  activePhase: string
  isActive: boolean
  isClosed: boolean
  startedAt?: string | null
  businessDaysElapsed: number
  warningBusinessDays: number
  targetBusinessDays: number
}

/** Acción disponible del servicio para el usuario actual; la calcula el API (H-07). */
export interface CalibrationServiceAvailableAction {
  key: string
  /** El usuario tiene la capacidad y el estado del servicio admite la acción. */
  visible: boolean
  /** Además se cumplen las condiciones para hacerla ahora. */
  enabled: boolean
  /** Por qué no se puede, cuando está visible pero no habilitada. */
  reason: string | null
  /** Capacidad que resuelve el paso. */
  pendingWith: string
}

/** Certificados de «Certificados a liberar» ligados a un servicio. */
export interface CalibrationServiceReleaseCertificates {
  total: number
  released: number
  /** Certificados a los que el laboratorio les pidió ajustes. */
  withAdjustments?: number
  items: {
    id: number
    documentNumber: string | null
    instrument: string | null
    serie: string | null
    status: string
    cutId: number | null
    deliveredAt?: string | null
    deliveryMethod?: 'plataforma' | 'correo' | 'whatsapp' | 'impreso' | null
    deliveryRecipient?: string | null
    /** Con ajustes pedidos: lo que el laboratorio observó. */
    observation?: string | null
  }[]
}

export interface CalibrationService {
  releaseCertificates?: CalibrationServiceReleaseCertificates | null
  /** Las cantidades de esta orden solo se registran en sus visitas. */
  managedByVisits?: boolean
  availableActions?: CalibrationServiceAvailableAction[]
  /** Cotización que reemplaza a esta: `alive` si sigue pendiente (y entonces esta no se ejecuta). */
  replacement?: {
    id: number
    status: string
    quoteCode: string | null
    alive: boolean
  } | null
  /** Siguiente tarea del flujo para el usuario y capacidad que la resuelve. */
  nextAction?: string | null
  pendingWith?: string | null
  id: number
  serviceCode: string
  quoteCode?: string | null
  odsCode?: string | null
  status: CalibrationServiceStatus
  approvalStatus: CalibrationServiceApprovalStatus
  customerId?: number | null
  scopeType: CalibrationServiceScopeType
  customerSite?: string | null
  executionCustomerName?: string | null
  executionSiteName?: string | null
  requestChannel?: string | null
  approvalChannel?: string | null
  approvalReference?: string | null
  validityDays?: number | null
  hasDiscount: boolean
  discountType?: string | null
  discountValue?: number | string | null
  paymentMethod?: string | null
  instrumentDeliveryTime?: string | null
  certificateDeliveryTime?: string | null
  onSiteCalibration?: boolean | null
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  city?: string | null
  department?: string | null
  address?: string | null
  commercialComments?: string | null
  quoteTerms?: CalibrationServiceQuoteTerms | null
  internalNotes?: string | null
  rejectionReason?: string | null
  isPaused?: boolean
  pauseReason?: string | null
  createdByUserId?: number | null
  approvedByUserId?: number | null
  approvedAt?: string | null
  rejectedByUserId?: number | null
  rejectedAt?: string | null
  odsGeneratedByUserId?: number | null
  odsGeneratedAt?: string | null
  otherFields?: Record<string, unknown>
  createdAt: string
  updatedAt: string
  customer?: CalibrationServiceCustomer | null
  createdBy?: CalibrationServiceUserSummary | null
  approvedBy?: CalibrationServiceUserSummary | null
  rejectedBy?: CalibrationServiceUserSummary | null
  odsGeneratedBy?: CalibrationServiceUserSummary | null
  items?: CalibrationServiceItem[]
  adjustments?: CalibrationServiceAdjustment[]
  cuts?: CalibrationServiceCut[]
  documents?: CalibrationServiceDocument[]
  events?: CalibrationServiceEvent[]
  slaIndicator?: CalibrationServiceSlaIndicator
}

export interface CalibrationServiceQuoteTerms {
  commercialComments?: string
  generalConditions?: string
  labCalibrationConditions?: string
  siteCalibrationConditions?: string
  paymentConditions?: string
  deliveryConditions?: string
  subcontractedServices?: string
  calibrationMethods?: string
  conformityDeclaration?: string
  capacityAndResources?: string
  complaintsAndPqrs?: string
}

export interface CalibrationServiceQuoteTermsTemplate {
  terms: CalibrationServiceQuoteTerms
  updatedAt?: string | null
  updatedByName?: string | null
}

export type CalibrationServiceCutTask =
  | 'ready_to_invoice'
  | 'unpaid'
  | 'receivable'
  | 'certificates_pending'

export interface CalibrationServiceFilters {
  search?: string
  status?: CalibrationServiceStatus
  approvalStatus?: CalibrationServiceApprovalStatus
  customerId?: number
  hasAdjustments?: string
  isReplacement?: string
  hasCutsReadyForInvoicing?: string
  hasCutsInvoiced?: string
  /** Tarea de cortes de Mis pendientes: servicios con algún corte en ese caso. */
  cutTask?: CalibrationServiceCutTask
  billingStatus?: 'enviado' | 'no_enviado'
  paymentStatus?: 'pagado' | 'pendiente'
  /** Servicios con algún certificado al que el laboratorio le pidió ajustes. */
  certificateAlerts?: 'true'
  /** Solo las cotizaciones que creó este usuario (filtro del servidor). */
  createdByUserId?: number
  limit?: number
  offset?: number
}

export interface CalibrationServiceCertificateSendResult {
  id: number
  serviceId: number
  sentBy: string
  sentAt: string
  status: 'success' | 'error'
  method: string
}

export interface CalibrationServiceCollectionBucket {
  invoiced: number
  collected: number
  outstanding: number
  cuts: number
  outstandingCuts: number
}

export interface CalibrationServiceListResponse {
  totalItems: number
  totalPages: number
  currentPage: number
  services: CalibrationService[]
  /** Servicios por estado con los mismos filtros, menos el de estado (embudo). */
  statusCounts?: Partial<Record<string, number>>
}

export interface CalibrationServiceAnalyticsFilters {
  dateFrom?: string
  dateTo?: string
  customerId?: number
  metrologistId?: number | 'unassigned'
  status?: CalibrationServiceStatus
  slaColor?: CalibrationServiceSlaIndicatorColor
  hasAdjustments?: boolean
  hasCuts?: boolean
  hasInvoice?: boolean
  hasPendingDocumentControl?: boolean
  tableAll?: boolean
  tableLimit?: number
  tableOffset?: number
}

export interface CalibrationServiceAnalyticsSummary {
  totalServices: number
  activeServices: number
  servicesWithAdjustments: number
  servicesWithCuts: number
  quotedValue: number | null
  approvedQuotedValue: number | null
  approvedAdjustmentValue: number | null
  invoicedValue: number | null
  /** Cobro de los cortes facturados, partido en contado y crédito (null sin la capacidad de ver precios). */
  collections?: {
    cash: CalibrationServiceCollectionBucket
    credit: CalibrationServiceCollectionBucket
  } | null
}

export interface CalibrationServiceAnalyticsFunnelItem {
  phase: string
  count: number
}

export interface CalibrationServiceAnalyticsMetrologist {
  key: string
  metrologistId?: number | null
  metrologistName: string
  total: number
  scheduled: number
  inExecution: number
  technicallyCompleted: number
  warningOrOverdue: number
  pendingClosure: number
}

export interface CalibrationServiceAnalyticsCustomer {
  customerName: string
  total: number
  warningOrOverdue: number
  withAdjustments: number
}

export interface CalibrationServiceAnalyticsFinancialTrendItem {
  month: string
  monthLabel: string
  quotedValue: number
  approvedQuotedValue: number
  approvedAdjustmentValue: number
  invoicedValue: number
}

export interface CalibrationServiceAnalyticsTableRow {
  id: number
  serviceCode: string
  quoteCode?: string | null
  odsCode?: string | null
  customerName: string
  status: CalibrationServiceStatus
  approvalStatus: CalibrationServiceApprovalStatus
  slaColor: CalibrationServiceSlaIndicatorColor
  slaLabel: string
  activePhase?: string | null
  metrologistName?: string | null
  adjustmentsCount: number
  cutsCount: number
  hasPendingDocumentControl: boolean
  totalValue?: number | null
  updatedAt?: string | null
}

export interface CalibrationServiceAnalyticsResponse {
  generatedAt: string
  limitedTechnicalView: boolean
  summary: CalibrationServiceAnalyticsSummary
  statusCounts: Partial<Record<CalibrationServiceStatus, number>>
  slaCounts: Partial<Record<CalibrationServiceSlaIndicatorColor, number>>
  activePhaseCounts: Record<string, number>
  funnel: CalibrationServiceAnalyticsFunnelItem[]
  metrologists: CalibrationServiceAnalyticsMetrologist[]
  customers: CalibrationServiceAnalyticsCustomer[]
  financialTrend: CalibrationServiceAnalyticsFinancialTrendItem[]
  adjustments: {
    total: number
    byStatus: Record<string, number>
    byType: Record<string, number>
  }
  cuts: Record<string, number>
  tableRows: CalibrationServiceAnalyticsTableRow[]
  tableTotalItems: number
  tableLimit: number
  tableOffset: number
  tableCurrentPage: number
  tableTotalPages: number
}

export interface CalibrationServiceSequenceConfig {
  initialized: boolean
  quotePrefix: string
  odsSuffix: string
  nextQuoteNumber: number | null
  nextOdsNumber: number | null
  labMetrologistUserId?: number | null
  quotePreview?: string | null
  odsPreview?: string | null
  initializedAt?: string | null
  initializedByName?: string | null
  updatedAt?: string | null
  updatedByName?: string | null
}

export interface CalibrationServiceSlaConfig {
  programmingWarningBusinessDays: number
  programmingTargetBusinessDays: number
  executionWarningBusinessDays: number
  executionTargetBusinessDays: number
  adminClosureWarningBusinessDays: number
  adminClosureTargetBusinessDays: number
  invoicingWarningBusinessDays: number
  invoicingTargetBusinessDays: number
  documentControlWarningBusinessDays: number
  documentControlTargetBusinessDays: number
  finalCloseWarningBusinessDays: number
  finalCloseTargetBusinessDays: number
  uploadWarningBusinessDays: number
  uploadTargetBusinessDays: number
  reviewWarningBusinessDays: number
  reviewTargetBusinessDays: number
  adjustmentWarningBusinessDays: number
  adjustmentTargetBusinessDays: number
  deliveryWarningBusinessDays: number
  deliveryTargetBusinessDays: number
  nextVisitWarningBusinessDays: number
  nextVisitTargetBusinessDays: number
  updatedAt?: string | null
  updatedByName?: string | null
}

export interface CalibrationServiceItemPayload {
  productId?: number | null
  itemName: string
  instrumentName?: string | null
  intervalText?: string | null
  quantity: number
  serviceType?: string | null
  unitPrice: number
  taxRate?: number
  subtotal?: number
  taxTotal?: number
  total?: number
  notes?: string | null
  sortOrder?: number
  otherFields?: Record<string, unknown>
}

export interface CalibrationServiceItemOtherFields {
  catalogPriceSource?: string
  calibrationPoints?: string
  calibrationPointCount?: number
  measurementRange?: string
  hasCalibrationPoints?: boolean
}

export interface CalibrationServicePayload {
  customerId?: number | null
  scopeType?: CalibrationServiceScopeType
  customerSite?: string | null
  executionCustomerName?: string | null
  executionSiteName?: string | null
  requestChannel?: string | null
  approvalChannel?: string | null
  approvalReference?: string | null
  validityDays?: number | null
  hasDiscount?: boolean
  discountType?: string | null
  discountValue?: number | null
  paymentMethod?: string | null
  instrumentDeliveryTime?: string | null
  certificateDeliveryTime?: string | null
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  city?: string | null
  department?: string | null
  address?: string | null
  commercialComments?: string | null
  quoteTerms?: CalibrationServiceQuoteTerms | null
  internalNotes?: string | null
  status?: Extract<CalibrationServiceStatus, 'draft' | 'pending_approval'>
  otherFields?: Record<string, unknown>
  items?: CalibrationServiceItemPayload[]
}

export interface CalibrationServiceDocumentUploadPayload {
  serviceId: string
  file: File
  documentType: CalibrationServiceDocumentType
  title?: string
  notes?: string
  cutId?: number | null
  generatedBySystem?: boolean
}

export interface CalibrationServiceRequestApprovalPayload {
  serviceId: string
}

export interface CalibrationServiceApprovePayload {
  serviceId: string
  approvalChannel: string
  approvalReference: string
  approvalNotes?: string | null
  approvedAt?: string
  evidenceDocumentId?: number | null
  onSiteCalibration: boolean
  hasEquipmentSale: boolean
}

export interface CalibrationServiceRejectPayload {
  serviceId: string
  approvalChannel: string
  approvalReference?: string | null
  rejectionReason: string
  lossReason: string
  rejectedAt?: string
  evidenceDocumentId?: number | null
}

export interface CalibrationServiceRequestChangesPayload {
  serviceId: string
  approvalChannel: string
  approvalReference?: string | null
  changeRequestReason: string
  requestedAt?: string
  evidenceDocumentId?: number | null
}

export interface CalibrationServiceIssueOdsPayload {
  serviceId: string
  issuedAt?: string
  executionCustomerName?: string | null
  executionSiteName?: string | null
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  city?: string | null
  department?: string | null
  address?: string | null
  internalNotes?: string | null
  scheduledFor?: string | null
  scheduleWindow?: string | null
  serviceComments?: string | null
  modificationReason?: string | null
  customerAgreements?: string | null
  signerName?: string | null
  signerRole?: string | null
  externalReference?: string | null
  receptionNotes?: string | null
}

export interface CalibrationServiceSchedulePayload {
  serviceId: string
  commitmentDate: string
  scheduledDate: string
  assignedMetrologistUserIds: number[]
  operationalResponsibleName: string
  operationalResponsibleRole?: string | null
  programmingNotes?: string | null
  scheduledAt?: string
}

export interface CalibrationServiceReschedulePayload {
  serviceId: string
  commitmentDate: string
  scheduledDate: string
  reprogrammingReason: string
  programmingNotes?: string | null
  rescheduledAt?: string
}

export interface CalibrationServiceReassignPayload {
  serviceId: string
  assignedMetrologistUserIds: number[]
  reassignmentReason: string
  operationalResponsibleName?: string | null
  operationalResponsibleRole?: string | null
  effectiveAt?: string
}

export interface CalibrationServicePausePayload {
  serviceId: string
  pauseReason: string
  pausedAt?: string
}

export interface CalibrationServiceResumePayload {
  serviceId: string
  resumeNotes?: string | null
  resumedAt?: string
}

export interface CalibrationServiceCancelPayload {
  serviceId: string
  cancellationReason: string
  cancelledAt?: string
}

export interface CalibrationServicePhysicalTraceabilityPayload {
  serviceId: string
  movementType: 'pickup' | 'delivery'
  occurredAt?: string
  contactName: string
  contactRole?: string | null
  location?: string | null
  notes?: string | null
}

export interface CalibrationServiceUpdateLogisticsControlPayload {
  serviceId: string
  /** Crea otra visita de ingreso en vez de corregir la pendiente. No se guarda en la ficha. */
  newBatch?: boolean
  intakeDate?: string | null
  deliveryDate?: string | null
  requesterCompanyName?: string | null
  requesterOfferNumber?: string | null
  requesterAddress?: string | null
  requesterPhone?: string | null
  requesterContactName?: string | null
  requesterCity?: string | null
  items: CalibrationServiceLogisticsControlItem[]
  noSerialAuthorization?: boolean | null
  calibrationPointsRequested?: boolean | null
  calibrationPointsDetails?: string | null
  specialCondition?: boolean | null
  specialConditionDetails?: string | null
  calibrationCertificateIncluded?: boolean | null
  stampIncluded?: boolean | null
  observations?: string | null
  receivedTransportCompany?: string | null
  receivedGuide?: string | null
  receivedByMetromedicsName?: string | null
  receivedByMetromedicsRole?: string | null
  deliveredByMetromedicsName?: string | null
  deliveredByMetromedicsRole?: string | null
  sentTransportCompany?: string | null
  sentGuide?: string | null
  deliveredToClientName?: string | null
  deliveredToClientSignature?: string | null
  receivedByClientName?: string | null
  receivedByClientSignature?: string | null
}

export interface CalibrationServiceSendLogisticsControlEmailPayload {
  serviceId: string
  recipientEmail?: string | null
  recipientName?: string | null
  sendWhatsApp?: boolean
  whatsappPhone?: string | null
}

export interface CalibrationServiceStartExecutionPayload {
  serviceId: string
  startedAt?: string
  executionNotes?: string | null
}

export interface CalibrationServiceClosePayload {
  serviceId: string
  closedAt?: string
  closingNotes?: string | null
}

export interface CalibrationServiceItemProgressEntryPayload {
  itemId: number
  operationalStatus: CalibrationServiceOperationalItemStatus
  technicalNotes?: string | null
  executedQuantity?: number | null
  scheduledFor?: string | null
  startedAt?: string | null
  completedAt?: string | null
}

export interface CalibrationServiceItemProgressPayload {
  serviceId: string
  items: CalibrationServiceItemProgressEntryPayload[]
}

export interface CalibrationServiceCreateCutItemPayload {
  serviceItemId: number
  quantity: number
}

export interface CalibrationServiceCreateCutPayload {
  serviceId: string
  cutType: CalibrationServiceCutType
  notes?: string | null
  releasedAt?: string
  items: CalibrationServiceCreateCutItemPayload[]
}

export interface CalibrationServiceCreateAdjustmentPayload {
  serviceId: string
  serviceItemId?: number | null
  changeType: CalibrationServiceAdjustmentType
  itemName?: string | null
  quotedQuantity?: number
  actualQuantity: number
  description: string
  technicalNotes?: string | null
  requiresCommercialAdjustment?: boolean
  contractModificationRequired?: boolean
  supportChannel?: string | null
  supportReference?: string | null
  supportNotifiedAt?: string
  reportedAt?: string
}

export interface CalibrationServiceReviewAdjustmentPayload {
  serviceId: string
  adjustmentId: string
  reviewStage?: 'technical' | 'commercial'
  decision?: Extract<
    CalibrationServiceAdjustmentStatus,
    'approved' | 'rejected'
  >
  technicalDecision?: 'approved' | 'rejected'
  technicalReviewNotes?: string | null
  technicalReviewerRole?: string | null
  technicalSignatureData?: string | null
  contractModificationRequired?: boolean
  supportChannel?: string | null
  supportReference?: string | null
  supportNotifiedAt?: string
  commercialNotes?: string | null
  pricingNotes?: string | null
  approvedUnitPrice?: number | null
  approvedTaxRate?: number | null
  approvedTaxTotal?: number | null
  approvedSubtotal?: number | null
  approvedTotal?: number | null
  useQuotedPrice?: boolean
  applyDiscount?: boolean
  customerApprovalRequired?: boolean
  reviewedAt?: string
}

export interface CalibrationServiceSendAdjustmentToCustomerPayload {
  serviceId: string
  adjustmentId: string
  recipientEmail?: string | null
  recipientName?: string | null
  sentAt?: string
  deadlineAt?: string
}

export interface CalibrationServiceRespondAdjustmentPayload {
  serviceId: string
  adjustmentId: string
  decision: 'approved' | 'rejected' | 'changes_requested'
  responseChannel?: string | null
  responseReference?: string | null
  notes?: string | null
  evidenceDocumentId?: number | null
  respondedAt?: string
}

export interface CalibrationServiceAdjustmentSendResult {
  service: CalibrationService
  delivery: {
    intendedRecipient?: string | null
    requestedRecipient?: string | null
    actualRecipient?: string | null
    isDevOverride: boolean
  }
}

export interface CalibrationServiceLogisticsEmailSendResult {
  service: CalibrationService
  document: CalibrationServiceDocument
  delivery: {
    intendedRecipient?: string | null
    requestedRecipient?: string | null
    actualRecipient?: string | null
    isDevOverride: boolean
  }
  whatsapp?: {
    sent: boolean
    reason?: string | null
    intendedRecipient?: string | null
    actualRecipient?: string | null
    isDevOverride: boolean
  } | null
}

export interface CalibrationServiceLoanEquipmentOption {
  id: number
  equipmentName: string | null
  internalCode: string | null
  brand?: string | null
  model?: string | null
  serialNumber?: string | null
}

export interface CalibrationServiceLoanEquipment
  extends CalibrationServiceLoanEquipmentOption {
  equipmentId: number
  outDate: string
  inDate: string | null
  returned: boolean
  visualOutInspection: string
  operationalOutTest: string
  observationsOut: string | null
  visualInInspection: string | null
  operationalInTest: string | null
  observationsIn: string | null
  registeredBy: string
}

export interface CalibrationServiceLoanOutPayload {
  serviceId: string
  equipmentId: number
  visualOutInspection?: string | null
  operationalOutTest?: string | null
  observationsOut?: string | null
}

export interface CalibrationServiceLoanReturnPayload {
  serviceId: string
  loanId: number
  visualInInspection?: string | null
  operationalInTest?: string | null
  observationsIn?: string | null
}

export interface CalibrationServiceSendPreviewResult {
  intendedRecipient?: string | null
  actualRecipient?: string | null
  isDevOverride: boolean
}

export interface CalibrationServiceMarkCutReadyPayload {
  serviceId: string
  cutId: string
  readyForInvoicingAt?: string
}

export interface CalibrationServiceMarkCutInvoicedPayload {
  serviceId: string
  cutId: string
  invoiceReference: string
  invoicedAt?: string
  invoiceNotes?: string | null
  invoiceEvidenceDocumentId?: number | null
  customerHasCredit: boolean
}

export interface CalibrationServiceRegisterCutPaymentPayload {
  serviceId: string
  cutId: string
}

export interface CalibrationServiceUpdateCutDocumentControlPayload {
  serviceId: string
  cutId: string
  expectedCertificates: number
  uploadedCertificates: number
  reviewedCertificates: number
  sentCertificates: number
  sendChannel?: string | null
  sentTo?: string | null
  sentAt?: string | null
  evidenceDocumentIds?: number[]
  notes?: string | null
}

export interface CalibrationServiceDocumentActionPayload {
  serviceId: string
  documentId?: string
  adjustmentId?: string
}

export interface CalibrationServiceSequenceConfigPayload {
  nextQuoteNumber: number
  nextOdsNumber: number
  labMetrologistUserId?: number | null
}

export type CalibrationServiceSlaConfigPayload = Omit<
  CalibrationServiceSlaConfig,
  'updatedAt' | 'updatedByName'
>

export interface CalibrationServiceMyQueueItem {
  serviceId: number
  serviceCode: string
  quoteCode?: string | null
  status: CalibrationServiceStatus
  hint: string
  actionUrl: string
  cutId?: number
  cutCode?: string
}

export interface CalibrationServiceMyQueueSection {
  key: string
  label: string
  count: number
  items: CalibrationServiceMyQueueItem[]
}

export interface CalibrationServiceMyQueue {
  total: number
  sections: CalibrationServiceMyQueueSection[]
}
