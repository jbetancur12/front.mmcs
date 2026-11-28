import {
  CalibrationService,
  CalibrationServiceCut
} from '../../types/calibrationService'
import {
  buildServiceItemNumbers,
  getServiceItemDetail,
  sortByServiceItemNumber
} from './CalibrationServiceItemLabel'
import {
  getApprovedFinancialImpactForItem,
  getApprovedPricingAdjustmentsForItem,
  toNumber
} from './detail/calibrationServiceDetailUtils'

export interface CutBillingLine {
  id: number
  number?: number
  name: string
  detail: string
  quantity: number
  unitPrice: number
  taxRate: number
  subtotal: number
  discount: number
  tax: number
  total: number
  /** Precio cotizado, solo si una novedad aprobada lo cambió. */
  quotedUnitPrice?: number
}

export interface CutBilling {
  lines: CutBillingLine[]
  subtotal: number
  discount: number
  tax: number
  total: number
  /** Descuento del servicio expresado como porcentaje (0 si no tiene). */
  discountRate: number
  /** Era un valor fijo y se repartió en proporción al corte. */
  isDiscountProrated: boolean
}

const round2 = (value: number) => Math.round(value * 100) / 100

/** Fracción de descuento (0 a 1) que le corresponde a cualquier parte del servicio. */
const getDiscountFraction = (service: CalibrationService) => {
  if (!service.hasDiscount) return 0
  const value = toNumber(service.discountValue)
  if (service.discountType === 'percentage') return value / 100

  const serviceSubtotal = (service.items || []).reduce(
    (sum, item) =>
      sum +
      toNumber(item.subtotal) +
      getApprovedFinancialImpactForItem(service, item.id).subtotal,
    0
  )
  return serviceSubtotal > 0 ? Math.min(value / serviceSubtotal, 1) : 0
}

/**
 * Valores de un corte para facturarlo, en el orden de la cotización. El precio es
 * el de la novedad aprobada si existe (misma regla del reporte gerencial) y el
 * descuento del servicio se aplica antes del IVA, como en la cotización.
 */
export const buildCutBilling = (
  cut: CalibrationServiceCut,
  service: CalibrationService | undefined
): CutBilling => {
  const numbers = buildServiceItemNumbers(service?.items)
  const fraction = service ? getDiscountFraction(service) : 0

  const lines = sortByServiceItemNumber(cut.items || [], numbers).map(
    (cutItem): CutBillingLine => {
      const item =
        service?.items?.find((entry) => entry.id === cutItem.serviceItemId) ||
        cutItem.serviceItem
      const approvedPrices = service
        ? getApprovedPricingAdjustmentsForItem(service, cutItem.serviceItemId)
            .map((adjustment) => adjustment.approvedUnitPrice)
            .filter((price) => price !== null && price !== undefined)
        : []
      const quotedPrice = toNumber(item?.unitPrice)
      const unitPrice = approvedPrices.length
        ? toNumber(approvedPrices[approvedPrices.length - 1])
        : quotedPrice
      const quantity = toNumber(cutItem.quantity)
      const taxRate = toNumber(item?.taxRate)
      const subtotal = round2(quantity * unitPrice)
      const discount = round2(subtotal * fraction)
      const tax = round2((subtotal - discount) * (taxRate / 100))

      return {
        id: cutItem.id,
        number: numbers.get(cutItem.serviceItemId),
        name: item?.itemName || `Ítem ${cutItem.serviceItemId}`,
        detail: item ? getServiceItemDetail(item) : '',
        quantity,
        unitPrice,
        taxRate,
        subtotal,
        discount,
        tax,
        total: round2(subtotal - discount + tax),
        quotedUnitPrice: unitPrice === quotedPrice ? undefined : quotedPrice
      }
    }
  )

  const sum = (key: 'subtotal' | 'discount' | 'tax' | 'total') =>
    round2(lines.reduce((total, line) => total + line[key], 0))

  return {
    lines,
    subtotal: sum('subtotal'),
    discount: sum('discount'),
    tax: sum('tax'),
    total: sum('total'),
    discountRate: round2(fraction * 100),
    isDiscountProrated: fraction > 0 && service?.discountType !== 'percentage'
  }
}

/** Número para pegar en otro programa: sin `$` ni puntos de miles, coma decimal. */
export const toPlainNumber = (value: number) =>
  String(round2(value)).replace('.', ',')

const toCell = (text: string) => text.replace(/\s+/g, ' ').trim()

/** Texto separado por tabulaciones, listo para pegar en una hoja de cálculo. */
export const buildCutClipboardTable = (
  billing: CutBilling,
  showPrices: boolean
) => {
  const header = [
    'N.º',
    'Descripción',
    'Cantidad',
    ...(showPrices
      ? ['Valor unitario', 'Descuento %', 'IVA %', 'Total con IVA']
      : [])
  ]
  const rows = billing.lines.map((line) => [
    line.number ? String(line.number) : '',
    toCell(line.name),
    toPlainNumber(line.quantity),
    ...(showPrices
      ? [
          toPlainNumber(line.unitPrice),
          toPlainNumber(billing.discountRate),
          toPlainNumber(line.taxRate),
          toPlainNumber(line.total)
        ]
      : [])
  ])
  return [header, ...rows].map((row) => row.join('\t')).join('\n')
}
