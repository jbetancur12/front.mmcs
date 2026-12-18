import { addMonths, format, isValid, parse } from 'date-fns'

/** Opciones del selector de periodo: las dos de siempre y «Otro» con un número de meses a elección. */
export type CalibrationPeriodOption = '6' | '12' | 'other'

export const MIN_PERIOD_MONTHS = 1
export const MAX_PERIOD_MONTHS = 120

const DAYS_PER_MONTH = 30.4375

const parseDay = (value: string) => parse(value, 'yyyy-MM-dd', new Date())

/**
 * Meses entre la calibración y la próxima ya guardadas, redondeados. Sin alguna de las dos fechas se toma 12, que es el
 * periodo usual.
 */
export const periodMonthsBetween = (
  calibrationDate: string,
  nextCalibrationDate: string
): number => {
  const from = parseDay(calibrationDate.slice(0, 10))
  const to = parseDay(nextCalibrationDate.slice(0, 10))
  if (!isValid(from) || !isValid(to)) return 12
  const months = Math.round(
    (to.getTime() - from.getTime()) / 86_400_000 / DAYS_PER_MONTH
  )
  return months >= MIN_PERIOD_MONTHS ? months : 12
}

export const optionForMonths = (months: number): CalibrationPeriodOption =>
  months === 6 ? '6' : months === 12 ? '12' : 'other'

/** Meses elegidos, o `null` si «Otro» no tiene un número entero válido. */
export const monthsForOption = (
  option: CalibrationPeriodOption,
  customMonths: string
): number | null => {
  if (option !== 'other') return Number(option)
  const months = Number(customMonths)
  return Number.isInteger(months) &&
    months >= MIN_PERIOD_MONTHS &&
    months <= MAX_PERIOD_MONTHS
    ? months
    : null
}

/** Próxima calibración `yyyy-MM-dd`, o `null` si la fecha no es válida. */
export const nextCalibrationFor = (
  calibrationDate: string,
  months: number
): string | null => {
  const from = parseDay(calibrationDate)
  return isValid(from) ? format(addMonths(from, months), 'yyyy-MM-dd') : null
}
