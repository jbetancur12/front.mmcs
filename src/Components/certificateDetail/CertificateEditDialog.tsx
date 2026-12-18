import React, { useEffect, useMemo, useState } from 'react'
import { Autocomplete, Box, CircularProgress, TextField } from '@mui/material'
import { isValid, parse } from 'date-fns'
import FormDialog, { FormDialogSection } from 'src/Components/Common/FormDialog'
import FormDateField from 'src/Components/Common/FormDateField'
import {
  useFetchDevicesNow,
  type DeviceCatalogItem
} from '@hooks/devices/useDevices'
import { notify } from 'src/utils/notify'
import { isFutureDay } from 'src/utils/dateOnly'
import {
  MAX_PERIOD_MONTHS,
  MIN_PERIOD_MONTHS,
  monthsForOption,
  nextCalibrationFor,
  optionForMonths,
  periodMonthsBetween,
  type CalibrationPeriodOption
} from './calibrationPeriod'
import CalibrationPeriodField from './CalibrationPeriodField'

export interface CertificateEditValues {
  deviceId: number | null
  city: string
  location: string
  sede: string
  activoFijo: string
  serie: string
  /** `yyyy-MM-dd` */
  calibrationDate: string
  /** `yyyy-MM-dd`; con la de calibración da el periodo actual (6, 12 u otro). */
  nextCalibrationDate: string
}

interface CertificateEditDialogProps {
  open: boolean
  onClose: () => void
  /** Valores actuales del certificado. */
  initial: CertificateEditValues
  /** Recibe solo los campos que cambiaron, listos para enviar. */
  onSave: (payload: Record<string, unknown>) => Promise<void>
}

const FULL_ROW = { gridColumn: '1 / -1' } as const

/**
 * Edición de los datos de un certificado en un solo formulario (reemplaza los
 * diálogos sueltos por campo). La próxima calibración se recalcula con el
 * periodo elegido (6, 12 u otro número de meses), que arranca en el que ya
 * tenía el certificado; antes quedaba siempre a un año.
 */
const CertificateEditDialog: React.FC<CertificateEditDialogProps> = ({
  open,
  onClose,
  initial,
  onSave
}) => {
  const fetchDevicesNow = useFetchDevicesNow()
  const [values, setValues] = useState<CertificateEditValues>(initial)
  const [devices, setDevices] = useState<DeviceCatalogItem[]>([])
  const [loadingDevices, setLoadingDevices] = useState(false)
  const [saving, setSaving] = useState(false)
  const [periodOption, setPeriodOption] =
    useState<CalibrationPeriodOption>('12')
  const [customMonths, setCustomMonths] = useState('')

  const initialMonths = useMemo(
    () =>
      periodMonthsBetween(initial.calibrationDate, initial.nextCalibrationDate),
    [initial.calibrationDate, initial.nextCalibrationDate]
  )

  useEffect(() => {
    if (!open) return
    setValues(initial)
    const option = optionForMonths(initialMonths)
    setPeriodOption(option)
    setCustomMonths(option === 'other' ? String(initialMonths) : '')
    setLoadingDevices(true)
    fetchDevicesNow()
      .then((list) =>
        setDevices(
          [...list].sort((a, b) =>
            String(a.name || '').localeCompare(String(b.name || ''), 'es', {
              sensitivity: 'base'
            })
          )
        )
      )
      .catch(() => notify.error('No se pudo cargar el catálogo de equipos'))
      .finally(() => setLoadingDevices(false))
    // Solo al abrir el diálogo: 'initial' llega como objeto nuevo y pisaría
    // lo que el usuario está editando
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const setField =
    (name: keyof CertificateEditValues) =>
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setValues((current) => ({ ...current, [name]: event.target.value }))

  const selectedMonths = monthsForOption(periodOption, customMonths)
  const nextCalibration =
    selectedMonths === null
      ? null
      : nextCalibrationFor(values.calibrationDate, selectedMonths)

  const handleSubmit = async () => {
    const payload: Record<string, unknown> = {}
    ;(['city', 'location', 'sede', 'activoFijo', 'serie'] as const).forEach(
      (key) => {
        if (values[key] !== initial[key]) payload[key] = values[key]
      }
    )
    if (values.deviceId && values.deviceId !== initial.deviceId) {
      payload.deviceId = values.deviceId
    }
    const dateChanged = values.calibrationDate !== initial.calibrationDate
    if (dateChanged || selectedMonths !== initialMonths) {
      if (!values.calibrationDate) {
        notify.error('Selecciona la fecha de calibración')
        return
      }
      if (selectedMonths === null) {
        notify.error(
          'Periodo no válido',
          `Escribe un número entero de meses entre ${MIN_PERIOD_MONTHS} y ${MAX_PERIOD_MONTHS}.`
        )
        return
      }
      const parsed = parse(values.calibrationDate, 'yyyy-MM-dd', new Date())
      if (isValid(parsed) && isFutureDay(parsed)) {
        notify.error(
          'Fecha no válida',
          'La fecha de calibración no puede ser posterior a hoy.'
        )
        return
      }
      if (dateChanged) payload.calibrationDate = values.calibrationDate
      if (nextCalibration) payload.nextCalibrationDate = nextCalibration
    }
    if (Object.keys(payload).length === 0) {
      onClose()
      return
    }
    setSaving(true)
    try {
      await onSave(payload)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const selectedDevice =
    devices.find((device) => Number(device.id) === values.deviceId) ?? null

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title='Editar datos del certificado'
      subtitle='Solo se guardan los campos que cambies.'
      submitLabel='Guardar cambios'
      onSubmit={handleSubmit}
      loading={saving}
      maxWidth='md'
    >
      <FormDialogSection title='Equipo'>
        <Box sx={FULL_ROW}>
          <Autocomplete<DeviceCatalogItem, false, false, false>
            options={devices}
            value={selectedDevice}
            loading={loadingDevices}
            onChange={(_event, option) =>
              setValues((current) => ({
                ...current,
                deviceId: option ? Number(option.id) : current.deviceId
              }))
            }
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(a, b) => Number(a.id) === Number(b.id)}
            noOptionsText='Sin resultados'
            loadingText='Cargando equipos…'
            renderInput={(params) => (
              <TextField
                {...params}
                label='Equipo'
                helperText='El certificado quedará asociado a este equipo.'
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <>
                      {loadingDevices ? (
                        <CircularProgress color='inherit' size={18} />
                      ) : null}
                      {params.InputProps.endAdornment}
                    </>
                  )
                }}
              />
            )}
          />
        </Box>
      </FormDialogSection>

      <FormDialogSection title='Ubicación'>
        <TextField
          fullWidth
          label='Ciudad'
          value={values.city}
          onChange={setField('city')}
        />
        <TextField
          fullWidth
          label='Ubicación'
          value={values.location}
          onChange={setField('location')}
        />
        <Box sx={FULL_ROW}>
          <TextField
            fullWidth
            label='Dirección'
            value={values.sede}
            onChange={setField('sede')}
          />
        </Box>
      </FormDialogSection>

      <FormDialogSection title='Identificación y calibración'>
        <TextField
          fullWidth
          label='Activo fijo'
          value={values.activoFijo}
          onChange={setField('activoFijo')}
        />
        <TextField
          fullWidth
          label='Serie'
          value={values.serie}
          onChange={setField('serie')}
        />
        <FormDateField
          label='Última calibración'
          name='calibrationDate'
          value={values.calibrationDate}
          onChange={(value) =>
            setValues((current) => ({ ...current, calibrationDate: value }))
          }
          disableFuture
        />
        <CalibrationPeriodField
          option={periodOption}
          customMonths={customMonths}
          onOptionChange={setPeriodOption}
          onCustomMonthsChange={setCustomMonths}
          suggestedMonths={initialMonths}
          nextCalibration={
            nextCalibration
              ? parse(nextCalibration, 'yyyy-MM-dd', new Date())
              : null
          }
        />
      </FormDialogSection>
    </FormDialog>
  )
}

export default CertificateEditDialog
