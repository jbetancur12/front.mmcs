import {
  CalibrationService,
  CalibrationServiceAdjustmentType
} from '../../types/calibrationService'

/**
 * Ítems sobre los que se puede reportar una novedad: todos los del servicio,
 * sin importar su estado técnico (un equipo que no se encontró nunca pasa de
 * «Programado»), salvo los que ya tienen una novedad vigente.
 */
export const splitAdjustmentItems = (
  service: Pick<CalibrationService, 'items' | 'adjustments'>
) => {
  const items = service.items || []
  const itemsWithAdjustment = new Set(
    (service.adjustments || [])
      .filter((adj) => adj.status !== 'rejected' && adj.serviceItemId != null)
      .map((adj) => adj.serviceItemId)
  )
  const eligibleItems = items.filter(
    (item) => !itemsWithAdjustment.has(item.id)
  )

  return {
    eligibleItems,
    blockedCount: items.length - eligibleItems.length
  }
}

/** Cantidad real sugerida: lo no recibido parte de 0; el resto, de lo cotizado. */
export const getDefaultActualQuantity = (
  changeType: CalibrationServiceAdjustmentType,
  quotedQuantity: number
) => (changeType === 'not_received' ? '0' : String(quotedQuantity))

/** Motivo por el que la cantidad real no concuerda con el tipo de novedad. */
export const getQuantityError = (
  changeType: CalibrationServiceAdjustmentType,
  quotedQuantity: number,
  actualQuantity: string
): string | null => {
  const actual = Number(actualQuantity)
  if (Number.isNaN(actual)) return null

  if (changeType === 'quantity_more' && actual <= quotedQuantity) {
    return `Cant. real (${actual}) debe ser MAYOR que cotizada (${quotedQuantity})`
  }
  if (
    (changeType === 'quantity_less' || changeType === 'not_received') &&
    actual >= quotedQuantity
  ) {
    return `Cant. real (${actual}) debe ser MENOR que cotizada (${quotedQuantity})`
  }
  return null
}
