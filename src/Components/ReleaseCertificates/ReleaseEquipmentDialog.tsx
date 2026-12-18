import React, { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  MenuItem,
  Radio,
  TextField,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material'
import SignalLoader from 'src/Components/Common/SignalLoader'
import {
  useReleaseCatalogs,
  useReleaseEquipmentSearch,
  useReleaseMatches
} from 'src/hooks/releaseCertificates/useReleaseCertificates'
import {
  RELEASE_MATCH_LABELS,
  ReleaseEquipmentCandidate,
  ReleaseNewEquipment,
  ReleaseTarget
} from './ReleaseCertificates.types'
import { brand, neutral, intent } from 'src/theme/designTokens'
import { useFeature } from 'src/hooks/useFeatureFlags'
import {
  MAX_PERIOD_MONTHS,
  MIN_PERIOD_MONTHS,
  monthsForOption,
  optionForMonths,
  type CalibrationPeriodOption
} from 'src/Components/certificateDetail/calibrationPeriod'

interface ReleaseEquipmentDialogProps {
  certificateId: number | null
  /** Anexo ligado a su principal: solo se confirma, no hay equipo que elegir. */
  confirmOnly: boolean
  releasing: boolean
  onClose: () => void
  onRelease: (
    target: ReleaseTarget | undefined,
    saveEquivalence: boolean,
    /** Solo con la entrega separada de la liberación. */
    deliverToPlatform?: boolean
  ) => void
}

const NEW = 'new'
const SEARCH_DEBOUNCE_MS = 300

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('es-CO') : '—'

/** Valor del selector de sede cuando la sede no está en la lista del cliente. */
const OTHER_SITE = '__otra__'

const EMPTY: ReleaseNewEquipment = {
  deviceId: '',
  certificateTypeId: '',
  city: '',
  location: '',
  sede: '',
  headquarter: '',
  activoFijo: '',
  serie: ''
}

interface EquipmentOptionProps {
  candidate: ReleaseEquipmentCandidate
  selected: boolean
  pdfSerie: string
  onSelect: () => void
}

/** Un equipo del cliente: con qué coincide y, si la serie no coincide, la diferencia a la vista. */
const EquipmentOption: React.FC<EquipmentOptionProps> = ({
  candidate,
  selected,
  pdfSerie,
  onSelect
}) => (
  <Box
    onClick={candidate.otherCertificateType ? undefined : onSelect}
    sx={{
      display: 'flex',
      gap: 1,
      alignItems: 'flex-start',
      p: 1.5,
      mb: 1,
      borderRadius: 2,
      cursor: candidate.otherCertificateType ? 'not-allowed' : 'pointer',
      opacity: candidate.otherCertificateType ? 0.55 : 1,
      border: '1px solid',
      borderColor: selected ? brand.ink : neutral.border,
      bgcolor: selected ? brand.softer : '#fff'
    }}
  >
    <Radio
      checked={selected}
      disabled={candidate.otherCertificateType}
      inputProps={{
        'aria-label': `Actualizar el equipo ${candidate.deviceName ?? candidate.id}`
      }}
    />
    <Box sx={{ minWidth: 0 }}>
      <Box
        sx={{
          display: 'flex',
          gap: 1,
          flexWrap: 'wrap',
          alignItems: 'center'
        }}
      >
        <Typography fontWeight={600}>
          {candidate.deviceName?.trim() ?? 'Equipo'}
        </Typography>
        <Chip size='small' label={RELEASE_MATCH_LABELS[candidate.matchBy]} />
        {candidate.typeMatches === false && (
          <Chip size='small' color='warning' label='Otro tipo de equipo' />
        )}
        {candidate.certificateTypeName && (
          <Chip
            size='small'
            variant='outlined'
            label={candidate.certificateTypeName}
          />
        )}
        {candidate.serieDiffers && (
          <Chip
            size='small'
            color='warning'
            variant='outlined'
            label='Serie distinta'
          />
        )}
      </Box>
      <Typography variant='body2' color='text.secondary'>
        Serie {candidate.serie || '—'} · Activo fijo{' '}
        {candidate.activoFijo || '—'} · {candidate.location || '—'}
        {candidate.sede ? ` · ${candidate.sede}` : ''}
      </Typography>
      {candidate.otherCertificateType && (
        <Typography
          variant='caption'
          sx={{ color: intent.warningInk, display: 'block' }}
        >
          Es el registro de «{candidate.certificateTypeName}» de este equipo: no
          se actualiza con este certificado.
        </Typography>
      )}
      {candidate.serieDiffers && (
        <Typography
          variant='caption'
          sx={{ color: intent.warningInk, display: 'block' }}
        >
          Serie del PDF: {pdfSerie || '—'} · serie del equipo:{' '}
          {candidate.serie || '—'}
        </Typography>
      )}
      <Typography variant='caption' color='text.secondary'>
        Calibrado {formatDate(candidate.calibrationDate)} · vence{' '}
        {formatDate(candidate.nextCalibrationDate)} (período de{' '}
        {candidate.suggestedMonths} meses)
      </Typography>
    </Box>
  </Box>
)

/** La analista elige el equipo del cliente (o crea uno) y confirma: nunca se sincroniza sin esto. */
const ReleaseEquipmentDialog: React.FC<ReleaseEquipmentDialogProps> = ({
  certificateId,
  confirmOnly,
  releasing,
  onClose,
  onRelease
}) => {
  const visitsOn = useFeature('calibration_visits')
  const [toPlatform, setToPlatform] = useState(true)
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const { data, isLoading } = useReleaseMatches(
    confirmOnly ? null : certificateId
  )
  const { data: catalogs } = useReleaseCatalogs(
    certificateId !== null && !confirmOnly
  )
  const [choice, setChoice] = useState<string>(NEW)
  const [periodOption, setPeriodOption] =
    useState<CalibrationPeriodOption>('12')
  const [customMonths, setCustomMonths] = useState('')
  const months = monthsForOption(periodOption, customMonths)
  // El periodo propuesto (el del equipo) puede no ser 6 ni 12: entonces queda en «Otro» con ese número
  const setMonths = (value: number) => {
    const option = optionForMonths(value)
    setPeriodOption(option)
    setCustomMonths(option === 'other' ? String(value) : '')
  }
  const [form, setForm] = useState<ReleaseNewEquipment>(EMPTY)
  const [remember, setRemember] = useState(true)
  const [searching, setSearching] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState<ReleaseEquipmentCandidate | null>(null)
  const [updateSerie, setUpdateSerie] = useState(false)

  const { data: found = [], isFetching: searchingNow } =
    useReleaseEquipmentSearch(certificateId, search, searching)

  useEffect(() => {
    const timer = setTimeout(
      () => setSearch(searchInput.trim()),
      SEARCH_DEBOUNCE_MS
    )
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    if (!data) return
    const first = data.candidates[0]
    if (first) {
      setChoice(String(first.id))
      setMonths(first.suggestedMonths)
    } else {
      setChoice(NEW)
      setMonths(data.prefill.months)
    }
    setPicked(null)
    setSearching(false)
    setSearchInput('')
    setUpdateSerie(false)
    setForm({
      ...EMPTY,
      deviceId: data.prefill.deviceId ?? '',
      certificateTypeId: data.prefill.certificateTypeId ?? '',
      city: data.prefill.city,
      headquarter: data.prefill.headquarter,
      serie: data.prefill.serie,
      activoFijo: data.prefill.activoFijo,
      location: data.prefill.location,
      sede: data.prefill.sede
    })
  }, [data])

  const creating = choice === NEW
  const sites = useMemo(() => data?.sites ?? [], [data])
  // La sede del equipo es el nombre de una sede del cliente; «otra» solo para una sede nueva.
  const [otherSite, setOtherSite] = useState(false)
  useEffect(() => {
    if (!data) return
    const known = data.sites.some(
      (site) => site.name === data.prefill.headquarter
    )
    setOtherSite(
      !known && (data.sites.length === 0 || Boolean(data.prefill.headquarter))
    )
  }, [data])
  const siteValue = otherSite
    ? OTHER_SITE
    : sites.some((site) => site.name === form.headquarter)
      ? form.headquarter
      : ''
  const chooseSite = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    if (value === OTHER_SITE) {
      setOtherSite(true)
      setForm((current) => ({ ...current, headquarter: '' }))
      return
    }
    setOtherSite(false)
    const site = sites.find((item) => item.name === value)
    setForm((current) => ({
      ...current,
      headquarter: value,
      // Al elegir una sede se propone su ciudad y su dirección.
      city: site?.city || current.city,
      sede: site?.address || current.sede
    }))
  }
  const selected = useMemo(
    () =>
      creating
        ? null
        : [
            ...(data?.candidates ?? []),
            ...(data?.sameType ?? []),
            ...(picked ? [picked] : [])
          ].find((item) => String(item.id) === choice) ?? null,
    [creating, data, picked, choice]
  )
  const missing =
    creating &&
    (!form.deviceId ||
      !form.certificateTypeId ||
      !form.city.trim() ||
      !form.location.trim() ||
      !form.sede.trim() ||
      !form.headquarter.trim())

  const choose = (candidate: ReleaseEquipmentCandidate, fromSearch = false) => {
    setChoice(String(candidate.id))
    setMonths(candidate.suggestedMonths)
    setUpdateSerie(false)
    if (fromSearch) setPicked(candidate)
  }

  const confirm = () => {
    const delivery = visitsOn ? toPlatform : undefined
    if (confirmOnly) return onRelease(undefined, false, delivery)
    if (months === null) return
    const target: ReleaseTarget = creating
      ? { mode: 'new', months, ...form }
      : {
          mode: 'existing',
          fileId: Number(choice),
          months,
          updateSerie: Boolean(selected?.serieDiffers && updateSerie)
        }
    onRelease(target, remember, delivery)
  }

  const set =
    (key: keyof ReleaseNewEquipment) =>
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setForm((current) => ({ ...current, [key]: event.target.value }))

  // Cliente de contado sin pago: no se puede liberar; se dice antes de llenar nada.
  const paymentBlock = data?.paymentBlock ?? null

  const pdfSerie = data?.prefill.serie ?? ''
  const sameType = data?.sameType ?? []

  return (
    <Dialog
      fullScreen={fullScreen}
      open={certificateId !== null}
      onClose={releasing ? undefined : onClose}
      fullWidth
      maxWidth='md'
    >
      <DialogTitle>Liberar certificado</DialogTitle>
      <DialogContent dividers>
        {confirmOnly ? (
          <Alert severity='info'>
            Este anexo queda liberado junto a su certificado principal; no crea
            otro equipo.
          </Alert>
        ) : isLoading || !data ? (
          <SignalLoader message='Buscando el equipo del cliente' />
        ) : (
          <>
            {paymentBlock && (
              <Alert severity='warning' sx={{ mb: 2 }}>
                <Typography variant='body2' fontWeight={600}>
                  Todavía no se puede liberar
                </Typography>
                <Typography variant='body2'>
                  {paymentBlock} Se registra en la pestaña Cortes de la orden.
                </Typography>
              </Alert>
            )}
            {data.prefill.copiedFrom && (
              <Alert severity='info' sx={{ mb: 2 }}>
                Este equipo ya tiene un registro de «
                {data.prefill.copiedFrom.certificateTypeName ?? 'otro tipo'}».
                Si eliges «Ninguno», el alta nueva toma de ahí la ciudad, la
                sede y la ubicación. Cada tipo de certificado es un registro
                aparte del equipo.
              </Alert>
            )}
            <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
              Elige el equipo del cliente que corresponde a este certificado, o
              crea uno nuevo. No se crea ni se actualiza nada hasta que
              confirmes.
            </Typography>

            {data.candidates.map((candidate) => (
              <EquipmentOption
                key={candidate.id}
                candidate={candidate}
                selected={choice === String(candidate.id)}
                pdfSerie={pdfSerie}
                onSelect={() => choose(candidate)}
              />
            ))}

            {sameType.length > 0 && (
              <Box sx={{ mt: 2, mb: 1 }}>
                <Typography variant='subtitle2'>
                  ¿Es alguno de estos? Mismo tipo de equipo, serie distinta
                </Typography>
                <Typography
                  variant='caption'
                  color='text.secondary'
                  sx={{ display: 'block', mb: 1 }}
                >
                  La serie del PDF es «{pdfSerie || 'sin dato'}». Si reconoces
                  tu equipo, elígelo.
                </Typography>
                {sameType.map((candidate) => (
                  <EquipmentOption
                    key={candidate.id}
                    candidate={candidate}
                    selected={choice === String(candidate.id)}
                    pdfSerie={pdfSerie}
                    onSelect={() => choose(candidate)}
                  />
                ))}
              </Box>
            )}

            <Box sx={{ mt: 1, mb: 1 }}>
              {searching ? (
                <>
                  <TextField
                    fullWidth
                    size='small'
                    autoFocus
                    label='Buscar en los equipos del cliente'
                    placeholder='Serie, activo fijo, ubicación, sede o tipo de equipo'
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    helperText={
                      search.length < 2
                        ? 'Escribe al menos 2 letras o números'
                        : searchingNow
                          ? 'Buscando…'
                          : `${found.length} resultado${found.length === 1 ? '' : 's'} (máximo 20)`
                    }
                    sx={{ mb: 1 }}
                  />
                  {found.map((candidate) => (
                    <EquipmentOption
                      key={candidate.id}
                      candidate={candidate}
                      selected={choice === String(candidate.id)}
                      pdfSerie={pdfSerie}
                      onSelect={() => choose(candidate, true)}
                    />
                  ))}
                </>
              ) : (
                <Button size='small' onClick={() => setSearching(true)}>
                  Buscar otro equipo del cliente
                </Button>
              )}
            </Box>

            <Box
              onClick={() => setChoice(NEW)}
              sx={{
                display: 'flex',
                gap: 1,
                alignItems: 'center',
                p: 1.5,
                borderRadius: 2,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: creating ? brand.ink : neutral.border,
                bgcolor: creating ? brand.softer : '#fff'
              }}
            >
              <Radio
                checked={creating}
                inputProps={{ 'aria-label': 'Crear un equipo nuevo' }}
              />
              <Typography fontWeight={600}>
                {data.candidates.length
                  ? 'Ninguno: es un equipo nuevo del cliente'
                  : 'No hay equipos parecidos: crear un equipo nuevo del cliente'}
              </Typography>
            </Box>

            {selected?.serieDiffers && (
              <Alert severity='warning' sx={{ mt: 2 }}>
                <Typography variant='body2' fontWeight={600}>
                  La serie no coincide
                </Typography>
                <Typography variant='body2'>
                  El certificado dice «{pdfSerie || 'sin dato'}» y el equipo «
                  {selected.serie || 'sin dato'}». Confirma que es el mismo
                  equipo antes de seguir. Quedará anotado en el historial.
                </Typography>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={updateSerie}
                      onChange={(event) => setUpdateSerie(event.target.checked)}
                    />
                  }
                  label='Corregir la serie del equipo con la del certificado'
                />
              </Alert>
            )}

            {creating && (
              <Grid container spacing={2} sx={{ mt: 0.5 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    fullWidth
                    size='small'
                    label='Tipo de equipo'
                    value={form.deviceId}
                    onChange={set('deviceId')}
                    helperText={
                      data.deviceSuggestions.length
                        ? `Sugerido por el instrumento del PDF`
                        : 'Sin sugerencia: elíjalo de la lista'
                    }
                  >
                    {(catalogs?.devices ?? []).map((device) => (
                      <MenuItem key={device.id} value={device.id}>
                        {device.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    fullWidth
                    size='small'
                    label='Tipo de certificado'
                    value={form.certificateTypeId}
                    onChange={set('certificateTypeId')}
                  >
                    {(catalogs?.certificateTypes ?? []).map((type) => (
                      <MenuItem key={type.id} value={type.id}>
                        {type.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    fullWidth
                    size='small'
                    label='Sede del cliente'
                    value={siteValue}
                    onChange={chooseSite}
                    SelectProps={{ displayEmpty: true }}
                    InputLabelProps={{ shrink: true }}
                    helperText={
                      sites.length
                        ? 'Elige la sede donde está el equipo: así queda ligado a ella.'
                        : 'Este cliente no tiene sedes registradas: escribe la sede y se creará.'
                    }
                  >
                    <MenuItem value='' disabled>
                      Elige una sede
                    </MenuItem>
                    {sites.map((site) => (
                      <MenuItem key={site.id} value={site.name}>
                        {site.name}
                        {site.city ? ` · ${site.city}` : ''}
                      </MenuItem>
                    ))}
                    <MenuItem value={OTHER_SITE}>Otra sede (escribir)</MenuItem>
                  </TextField>
                </Grid>
                {otherSite && (
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size='small'
                      label='Nombre de la sede nueva'
                      value={form.headquarter}
                      onChange={set('headquarter')}
                      helperText='Se crea como sede nueva del cliente al liberar, con la dirección y la ciudad de abajo.'
                    />
                  </Grid>
                )}
                {(
                  [
                    ['city', 'Ciudad'],
                    ['sede', 'Sede (dirección)'],
                    ['location', 'Ubicación'],
                    ['serie', 'Serie'],
                    ['activoFijo', 'Activo fijo']
                  ] as [keyof ReleaseNewEquipment, string][]
                ).map(([key, label]) => (
                  <Grid item xs={12} sm={6} key={key}>
                    <TextField
                      fullWidth
                      size='small'
                      label={label}
                      value={form[key]}
                      onChange={set(key)}
                    />
                  </Grid>
                ))}
              </Grid>
            )}

            <Box
              sx={{
                display: 'flex',
                gap: 2,
                flexWrap: 'wrap',
                alignItems: 'center',
                mt: 2
              }}
            >
              <TextField
                select
                size='small'
                label='Próxima calibración'
                value={periodOption}
                onChange={(event) => {
                  const option = event.target.value as CalibrationPeriodOption
                  setPeriodOption(option)
                  if (option === 'other' && !customMonths) setCustomMonths('12')
                }}
                sx={{ minWidth: 200 }}
              >
                <MenuItem value='12'>A 12 meses</MenuItem>
                <MenuItem value='6'>A 6 meses</MenuItem>
                <MenuItem value='other'>Otro (número de meses)</MenuItem>
              </TextField>
              {periodOption === 'other' && (
                <TextField
                  size='small'
                  type='number'
                  label='Número de meses'
                  value={customMonths}
                  onChange={(event) => setCustomMonths(event.target.value)}
                  inputProps={{
                    min: MIN_PERIOD_MONTHS,
                    max: MAX_PERIOD_MONTHS,
                    step: 1
                  }}
                  error={months === null}
                  helperText={
                    months === null
                      ? `Entre ${MIN_PERIOD_MONTHS} y ${MAX_PERIOD_MONTHS}`
                      : undefined
                  }
                  sx={{ width: 160 }}
                />
              )}
              <FormControlLabel
                control={
                  <Checkbox
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                  />
                }
                label='Recordar este tipo de equipo para el instrumento'
              />
            </Box>
          </>
        )}
        {visitsOn && (
          <Box sx={{ mt: 2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={toPlatform}
                  onChange={(event) => setToPlatform(event.target.checked)}
                />
              }
              label='Entregar al cliente por la plataforma'
            />
            <Typography
              variant='caption'
              color='text.secondary'
              display='block'
            >
              Desmárcalo si lo recibe por correo, WhatsApp o impreso: se guarda
              en su equipo y la entrega se registra en Pendientes › Entregas.
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={releasing}>
          Cancelar
        </Button>
        <Button
          variant='contained'
          disabled={
            releasing ||
            (!confirmOnly &&
              (isLoading ||
                missing ||
                months === null ||
                Boolean(paymentBlock)))
          }
          onClick={confirm}
          sx={{ bgcolor: brand.main, '&:hover': { bgcolor: brand.hover } }}
        >
          {confirmOnly
            ? 'Confirmar y liberar'
            : creating
              ? 'Crear equipo y liberar'
              : 'Actualizar equipo y liberar'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ReleaseEquipmentDialog
