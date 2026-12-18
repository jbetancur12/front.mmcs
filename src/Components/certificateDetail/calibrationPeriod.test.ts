import { describe, expect, it } from 'vitest'
import {
  monthsForOption,
  nextCalibrationFor,
  optionForMonths,
  periodMonthsBetween
} from './calibrationPeriod'

describe('periodMonthsBetween', () => {
  it('reconoce un certificado a 6 meses', () => {
    expect(periodMonthsBetween('2026-03-01', '2026-09-01')).toBe(6)
  })

  it('reconoce un certificado a 12 meses aunque llegue con hora', () => {
    expect(
      periodMonthsBetween('2026-03-01T00:00:00.000Z', '2027-03-01T00:00:00Z')
    ).toBe(12)
  })

  it('reconoce otros periodos', () => {
    expect(periodMonthsBetween('2026-01-15', '2027-07-15')).toBe(18)
    expect(periodMonthsBetween('2026-01-31', '2026-04-30')).toBe(3)
  })

  it('sin próxima calibración usa 12', () => {
    expect(periodMonthsBetween('2026-03-01', '')).toBe(12)
  })
})

describe('optionForMonths y monthsForOption', () => {
  it('6 y 12 son opciones fijas; lo demás es «Otro»', () => {
    expect(optionForMonths(6)).toBe('6')
    expect(optionForMonths(12)).toBe('12')
    expect(optionForMonths(24)).toBe('other')
  })

  it('valida el número de meses de «Otro»', () => {
    expect(monthsForOption('6', '')).toBe(6)
    expect(monthsForOption('other', '24')).toBe(24)
    expect(monthsForOption('other', '')).toBeNull()
    expect(monthsForOption('other', '0')).toBeNull()
    expect(monthsForOption('other', '2.5')).toBeNull()
    expect(monthsForOption('other', '121')).toBeNull()
  })
})

describe('nextCalibrationFor', () => {
  it('suma los meses del periodo, no siempre un año', () => {
    expect(nextCalibrationFor('2026-03-05', 6)).toBe('2026-09-05')
    expect(nextCalibrationFor('2026-03-05', 12)).toBe('2027-03-05')
  })

  it('a fin de mes queda en el último día del mes de destino', () => {
    expect(nextCalibrationFor('2026-08-31', 6)).toBe('2027-02-28')
  })

  it('fecha inválida devuelve null', () => {
    expect(nextCalibrationFor('', 6)).toBeNull()
  })
})
