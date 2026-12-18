import { getApiErrorReason, parseApiError } from 'src/utils/apiError'
import React, { useState, useEffect } from 'react'
import { Box } from '@mui/material'
import { addMonths } from 'date-fns'
import toast from 'react-hot-toast'
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'
import useAxiosPrivate from '@utils/use-axios-private'
import FormDialog, { FormDialogSection } from './Common/FormDialog'
import FileDropZone from './Common/FileDropZone'
import { isFutureDay } from 'src/utils/dateOnly'
import { notify } from 'src/utils/notify'

import { logger } from 'src/utils/logger'
import CalibrationPeriodField from './certificateDetail/CalibrationPeriodField'
import {
  MAX_PERIOD_MONTHS,
  MIN_PERIOD_MONTHS,
  monthsForOption,
  optionForMonths,
  type CalibrationPeriodOption
} from './certificateDetail/calibrationPeriod'

interface UpdateCertificateModalProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  id?: string
  /** Periodo actual del certificado en meses; el selector arranca en él. Sin dato, 12. */
  currentPeriodMonths?: number
}

const FULL_ROW = { gridColumn: { sm: '1 / -1' } }

/**
 * Reemplaza el PDF de un certificado y renueva sus fechas de calibración. La próxima se calcula con el periodo
 * elegido (6, 12 u otro número de meses), que arranca en el que ya tenía el certificado.
 */
const UpdateCertificateModal: React.FC<UpdateCertificateModalProps> = ({
  open,
  onClose,
  onSuccess,
  id,
  currentPeriodMonths = 12
}) => {
  const axiosPrivate = useAxiosPrivate()
  const [previousDate, setPreviousDate] = useState('')
  const [periodOption, setPeriodOption] =
    useState<CalibrationPeriodOption>('12')
  const [customMonths, setCustomMonths] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [fileInputKey, setFileInputKey] = useState(Date.now())

  const resetForm = () => {
    const option = optionForMonths(currentPeriodMonths)
    setPreviousDate('')
    setPeriodOption(option)
    setCustomMonths(option === 'other' ? String(currentPeriodMonths) : '')
    setFile(null)
    setFileInputKey(Date.now())
  }

  // Limpiar el formulario cuando el modal se abre
  useEffect(() => {
    if (open) {
      resetForm()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const selectedMonths = monthsForOption(periodOption, customMonths)
  const nextDate =
    previousDate && selectedMonths !== null
      ? addMonths(new Date(previousDate), selectedMonths).toISOString()
      : ''

  // Mientras se teclea una fecha a medias (p. ej. "05/1"), el selector avisa con una fecha inválida:
  // toISOString lanzaría "Invalid time value". Se espera a que la fecha esté completa.
  const handleChangeCalibrationDate = (date: Date | null) => {
    if (!date || Number.isNaN(date.getTime())) return
    if (isFutureDay(date)) {
      notify.warning(
        'Fecha no válida',
        'La fecha de calibración no puede ser posterior a hoy.'
      )
      return
    }
    setPreviousDate(date.toISOString())
  }

  const handleSave = async () => {
    if (!file || !previousDate) return
    if (!nextDate) {
      notify.warning(
        'Periodo no válido',
        `Escribe un número entero de meses entre ${MIN_PERIOD_MONTHS} y ${MAX_PERIOD_MONTHS}.`
      )
      return
    }
    if (isFutureDay(new Date(previousDate))) {
      notify.warning(
        'Fecha no válida',
        'La fecha de calibración no puede ser posterior a hoy.'
      )
      return
    }

    try {
      const formData = new FormData()
      formData.append('pdf', file as Blob)
      formData.append('calibrationDate', previousDate)
      formData.append('nextCalibrationDate', nextDate)
      formData.append('id', id as string)

      setLoading(true)
      const response = await axiosPrivate.put('/files', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      if (response.status === 201) {
        setLoading(false)
        toast.success('Certificado actualizado exitosamente', {
          duration: 4000,
          position: 'top-center'
        })
        // Notificar éxito al componente padre para refrescar datos
        onSuccess()
        resetForm()
        // Delay antes de cerrar para que el aviso sea visible
        setTimeout(() => {
          onClose()
        }, 500)
      }
    } catch (error: unknown) {
      setLoading(false)
      logger.error('Error al guardar los datos del certificado:', error)

      // Archivo duplicado (409)
      if (parseApiError(error).status === 409) {
        toast.error(
          getApiErrorReason(error) ||
            'El archivo con este nombre ya existe. Por favor, renombre el archivo e intente nuevamente.',
          { duration: 5000, position: 'top-center' }
        )
      } else {
        toast.error('Error al actualizar el certificado. Intenta nuevamente.', {
          duration: 4000,
          position: 'top-center'
        })
      }
    }
  }

  return (
    <>
      <FormDialog
        open={open}
        onClose={loading ? () => undefined : onClose}
        title='Actualizar certificado'
        subtitle='Sube el nuevo PDF y renueva las fechas de calibración'
        submitLabel='Actualizar certificado'
        onSubmit={() => void handleSave()}
        loading={loading}
        submitDisabled={!file || !previousDate}
        maxWidth='sm'
      >
        <FormDialogSection title='Certificado en PDF'>
          <Box sx={FULL_ROW}>
            <FileDropZone
              file={file}
              onFileSelected={setFile}
              inputKey={fileInputKey}
              disabled={loading}
              onReject={(message) =>
                toast.error(message, { duration: 3000, position: 'top-center' })
              }
            />
          </Box>
        </FormDialogSection>

        <FormDialogSection title='Fechas de calibración'>
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              label='Fecha de calibración'
              value={previousDate ? new Date(previousDate) : null}
              onChange={handleChangeCalibrationDate}
              disableFuture
              slotProps={{
                textField: {
                  required: true,
                  helperText: 'No puede ser una fecha futura'
                }
              }}
            />
          </LocalizationProvider>
          <CalibrationPeriodField
            option={periodOption}
            customMonths={customMonths}
            onOptionChange={setPeriodOption}
            onCustomMonthsChange={setCustomMonths}
            suggestedMonths={currentPeriodMonths}
            nextCalibration={nextDate ? new Date(nextDate) : null}
          />
        </FormDialogSection>
      </FormDialog>
    </>
  )
}

export default UpdateCertificateModal
