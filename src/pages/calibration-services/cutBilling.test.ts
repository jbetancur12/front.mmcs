import { describe, expect, it } from 'vitest'
import {
  CalibrationService,
  CalibrationServiceCut
} from '../../types/calibrationService'
import { buildCutBilling, buildCutClipboardTable } from './cutBilling'

const buildService = (extra: Partial<CalibrationService> = {}) =>
  ({
    items: [
      {
        id: 1,
        sortOrder: 0,
        itemName: 'Balanza',
        quantity: 4,
        unitPrice: '1000',
        taxRate: '19',
        subtotal: '4000'
      },
      {
        id: 2,
        sortOrder: 1,
        itemName: 'Bomba',
        quantity: 1,
        unitPrice: '6000',
        taxRate: '19',
        subtotal: '6000'
      }
    ],
    adjustments: [],
    ...extra
  }) as unknown as CalibrationService

const cut = {
  items: [
    { id: 11, serviceItemId: 2, quantity: 1 },
    { id: 10, serviceItemId: 1, quantity: 2 }
  ]
} as unknown as CalibrationServiceCut

describe('buildCutBilling', () => {
  it('valora la cantidad del corte en el orden de la cotización', () => {
    const billing = buildCutBilling(cut, buildService())

    expect(billing.lines.map((line) => line.number)).toEqual([1, 2])
    expect(billing.subtotal).toBe(8000)
    expect(billing.tax).toBe(1520)
    expect(billing.total).toBe(9520)
  })

  it('aplica el descuento porcentual antes del IVA', () => {
    const billing = buildCutBilling(
      cut,
      buildService({
        hasDiscount: true,
        discountType: 'percentage',
        discountValue: 10
      })
    )

    expect(billing.discount).toBe(800)
    expect(billing.tax).toBe(1368)
    expect(billing.total).toBe(8568)
    expect(billing.isDiscountProrated).toBe(false)
  })

  it('reparte un descuento fijo en proporción al corte', () => {
    const billing = buildCutBilling(
      cut,
      buildService({
        hasDiscount: true,
        discountType: 'fixed',
        discountValue: 1000
      })
    )

    expect(billing.discountRate).toBe(10)
    expect(billing.discount).toBe(800)
    expect(billing.isDiscountProrated).toBe(true)
  })

  it('usa el precio de la novedad aprobada y recuerda el cotizado', () => {
    const billing = buildCutBilling(
      cut,
      buildService({
        adjustments: [
          {
            serviceItemId: 1,
            status: 'approved',
            changeType: 'quantity_increase',
            approvedUnitPrice: '1500'
          }
        ] as unknown as CalibrationService['adjustments']
      })
    )

    expect(billing.lines[0].unitPrice).toBe(1500)
    expect(billing.lines[0].quotedUnitPrice).toBe(1000)
    expect(billing.lines[1].quotedUnitPrice).toBeUndefined()
  })

  it('copia la tabla sin precios para quien no puede verlos', () => {
    const table = buildCutClipboardTable(
      buildCutBilling(cut, buildService()),
      false
    )

    expect(table).toBe('N.º\tDescripción\tCantidad\n1\tBalanza\t2\n2\tBomba\t1')
  })
})
