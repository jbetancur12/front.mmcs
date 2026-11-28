import { describe, expect, it } from 'vitest'
import {
  buildServiceItemNumbers,
  sortByServiceItemNumber
} from './CalibrationServiceItemLabel'
import { CalibrationService } from '../../types/calibrationService'

const items = [
  { id: 30, sortOrder: 2 },
  { id: 10, sortOrder: 0 },
  { id: 20, sortOrder: 1 }
] as NonNullable<CalibrationService['items']>

describe('sortByServiceItemNumber', () => {
  it('ordena las líneas de un corte como la cotización', () => {
    const lines = [{ serviceItemId: 30 }, { serviceItemId: 10 }]

    expect(
      sortByServiceItemNumber(lines, buildServiceItemNumbers(items))
    ).toEqual([{ serviceItemId: 10 }, { serviceItemId: 30 }])
  })

  it('deja al final las líneas sin número', () => {
    const lines = [{ serviceItemId: 99 }, { serviceItemId: 20 }]

    expect(
      sortByServiceItemNumber(lines, buildServiceItemNumbers(items))
    ).toEqual([{ serviceItemId: 20 }, { serviceItemId: 99 }])
  })
})
