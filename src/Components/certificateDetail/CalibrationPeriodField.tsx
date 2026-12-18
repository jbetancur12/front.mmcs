import React from 'react'
import { Box, MenuItem, TextField } from '@mui/material'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  MAX_PERIOD_MONTHS,
  MIN_PERIOD_MONTHS,
  monthsForOption,
  type CalibrationPeriodOption
} from './calibrationPeriod'

interface CalibrationPeriodFieldProps {
  option: CalibrationPeriodOption
  customMonths: string
  onOptionChange: (option: CalibrationPeriodOption) => void
  onCustomMonthsChange: (value: string) => void
  /** Meses que se proponen al pasar a «Otro» sin número escrito. */
  suggestedMonths: number
  /** Próxima calibración ya calculada, o `null` si falta la fecha o el periodo. */
  nextCalibration: Date | null
}

const FULL_ROW = { gridColumn: '1 / -1' } as const

/**
 * Periodo de calibración de un certificado (6 meses, 12 meses u otro número de meses) y la próxima calibración que
 * resulta. Va dentro de un `FormDialogSection`: cada pieza es una celda de su cuadrícula.
 */
const CalibrationPeriodField: React.FC<CalibrationPeriodFieldProps> = ({
  option,
  customMonths,
  onOptionChange,
  onCustomMonthsChange,
  suggestedMonths,
  nextCalibration
}) => {
  const invalidCustom = monthsForOption(option, customMonths) === null

  return (
    <>
      <TextField
        select
        fullWidth
        label='Periodo de calibración'
        value={option}
        onChange={(event) => {
          const next = event.target.value as CalibrationPeriodOption
          onOptionChange(next)
          if (next === 'other' && !customMonths) {
            onCustomMonthsChange(String(suggestedMonths))
          }
        }}
      >
        <MenuItem value='6'>6 meses</MenuItem>
        <MenuItem value='12'>12 meses</MenuItem>
        <MenuItem value='other'>Otro (número de meses)</MenuItem>
      </TextField>
      {option === 'other' && (
        <TextField
          fullWidth
          type='number'
          label='Número de meses'
          value={customMonths}
          onChange={(event) => onCustomMonthsChange(event.target.value)}
          inputProps={{
            min: MIN_PERIOD_MONTHS,
            max: MAX_PERIOD_MONTHS,
            step: 1
          }}
          error={invalidCustom}
          helperText={
            invalidCustom
              ? `Entre ${MIN_PERIOD_MONTHS} y ${MAX_PERIOD_MONTHS} meses`
              : ' '
          }
        />
      )}
      <Box
        sx={{
          ...(option === 'other' ? {} : FULL_ROW),
          alignSelf: 'center',
          color: 'text.secondary',
          fontSize: 13
        }}
      >
        {nextCalibration ? (
          <>
            Próxima calibración:{' '}
            <strong>
              {format(nextCalibration, "d 'de' MMMM 'de' yyyy", {
                locale: es
              })}
            </strong>
          </>
        ) : (
          'La próxima calibración se calcula con la fecha y el periodo.'
        )}
      </Box>
    </>
  )
}

export default CalibrationPeriodField
