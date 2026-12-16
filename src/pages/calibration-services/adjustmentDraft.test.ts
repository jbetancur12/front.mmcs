import { describe, expect, it } from 'vitest'
import { CalibrationService } from '../../types/calibrationService'
import {
  getDefaultActualQuantity,
  getQuantityError,
  splitAdjustmentItems
} from './adjustmentDraft'

const buildService = (adjustments: unknown[] = []) =>
  ({
    items: [
      { id: 1, quantity: 1, otherFields: { operationalStatus: 'completed' } },
      { id: 2, quantity: 1, otherFields: { operationalStatus: 'in_progress' } },
      { id: 4, quantity: 1, otherFields: { operationalStatus: 'scheduled' } },
      { id: 6, quantity: 11, otherFields: {} }
    ],
    adjustments
  }) as unknown as CalibrationService

const idsOf = (service: CalibrationService) =>
  splitAdjustmentItems(service).eligibleItems.map((item) => item.id)

describe('splitAdjustmentItems', () => {
  it('incluye los ítems que no se han ejecutado', () => {
    expect(idsOf(buildService())).toEqual([1, 2, 4, 6])
  })

  it('excluye y cuenta los que ya tienen una novedad vigente', () => {
    const service = buildService([
      { serviceItemId: 4, status: 'reported' },
      { serviceItemId: 6, status: 'rejected' },
      { serviceItemId: null, status: 'reported' }
    ])
    expect(idsOf(service)).toEqual([1, 2, 6])
    expect(splitAdjustmentItems(service).blockedCount).toBe(1)
  })
})

describe('cantidad real de la novedad', () => {
  it('lo no recibido parte de 0 y el resto de lo cotizado', () => {
    expect(getDefaultActualQuantity('not_received', 11)).toBe('0')
    expect(getDefaultActualQuantity('quantity_less', 11)).toBe('11')
  })

  it('no recibido exige una cantidad menor que la cotizada', () => {
    expect(getQuantityError('not_received', 11, '11')).toContain('MENOR')
    expect(getQuantityError('not_received', 11, '0')).toBeNull()
  })

  it('valida cantidad mayor y menor, y no limita el cambio de alcance', () => {
    expect(getQuantityError('quantity_more', 2, '2')).toContain('MAYOR')
    expect(getQuantityError('quantity_more', 2, '3')).toBeNull()
    expect(getQuantityError('quantity_less', 2, '2')).toContain('MENOR')
    expect(getQuantityError('scope_change', 2, '2')).toBeNull()
  })
})
