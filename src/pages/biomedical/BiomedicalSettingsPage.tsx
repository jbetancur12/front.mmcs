import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  FormControlLabel,
  MenuItem,
  Paper,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import {
  Add,
  ArrowBack,
  ContentCopy,
  Edit,
  SettingsOutlined
} from '@mui/icons-material'
import LmsPageHeader from 'src/Components/lms/admin/LmsPageHeader'
import FormDialog from 'src/Components/Common/FormDialog'
import SignalLoader from 'src/Components/Common/SignalLoader'
import {
  BiomedicalTemplateInput,
  useBiomedicalOptions,
  useSaveBiomedicalIssuer,
  useSaveBiomedicalSequence,
  useSaveBiomedicalTemplate
} from 'src/hooks/useBiomedical'
import { PERMISSIONS } from 'src/constants/permissions'
import { missingIssuerData } from 'src/utils/biomedical'
import { useCan } from 'src/utils/functions'
import { getApiErrorMessage } from 'src/utils/apiError'
import type { BiomedicalIssuer, BiomedicalSequence } from 'src/types/biomedical'
import TermsEditor from './TermsEditor'
import { brand, neutral } from 'src/theme/designTokens'

const cardSx = {
  p: { xs: 2, md: 3 },
  borderRadius: '16px',
  border: `1px solid ${neutral.border}`
}

const primarySx = {
  bgcolor: brand.main,
  '&:hover': { bgcolor: brand.hover }
}

const twoColumns = {
  display: 'grid',
  gap: 2,
  pt: 1,
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }
}

const ISSUER_FIELDS: Array<[keyof BiomedicalIssuer, string]> = [
  ['name', 'Nombre en el encabezado'],
  ['legalName', 'Razón social'],
  ['nit', 'NIT'],
  ['address', 'Dirección'],
  ['city', 'Ciudad'],
  ['phone', 'Teléfono'],
  ['email', 'Correo de contacto'],
  ['documentCode', 'Código del formato'],
  ['documentVersion', 'Versión del formato'],
  ['documentDate', 'Fecha del formato'],
  ['bankAccount', 'Cuenta bancaria (como se lee en la oferta)'],
  ['paymentEmail', 'Correo para soportes de pago']
]

const SequenceForm = ({ sequence }: { sequence: BiomedicalSequence }) => {
  const canReset = useCan(PERMISSIONS.BIOMEDICAL_CONFIG_SEQUENCE_RESET)
  const save = useSaveBiomedicalSequence()
  const [prefix, setPrefix] = useState(sequence.quotePrefix)
  const [next, setNext] = useState(String(sequence.nextQuoteNumber ?? ''))
  const locked = sequence.initialized && !canReset

  return (
    <Paper elevation={0} sx={{ ...cardSx, maxWidth: 640 }}>
      <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
        Un solo consecutivo para las dos empresas. Escribe el número que llevará
        la próxima cotización; después no se puede bajar.
      </Typography>
      {locked && (
        <Alert severity='info' sx={{ mb: 2 }}>
          Ya está en uso: solo un administrador puede cambiarlo.
        </Alert>
      )}
      <Box sx={twoColumns}>
        <TextField
          label='Prefijo'
          value={prefix}
          disabled={locked}
          onChange={(event) => setPrefix(event.target.value)}
        />
        <TextField
          type='number'
          label='Siguiente número'
          value={next}
          disabled={locked}
          onChange={(event) => setNext(event.target.value)}
          inputProps={{ min: 1 }}
        />
      </Box>
      {next && (
        <Typography variant='body2' sx={{ mt: 2 }}>
          Próxima cotización:{' '}
          <strong>
            {prefix}
            {next.padStart(4, '0')}
          </strong>
        </Typography>
      )}
      <Button
        variant='contained'
        sx={{ ...primarySx, mt: 2 }}
        disabled={locked || !Number(next) || save.isLoading}
        onClick={() =>
          save.mutate({
            nextQuoteNumber: Number(next),
            quotePrefix: prefix
          })
        }
      >
        Guardar consecutivo
      </Button>
    </Paper>
  )
}

const BiomedicalSettingsPage = () => {
  const navigate = useNavigate()
  const { data, error } = useBiomedicalOptions(true)
  const [tab, setTab] = useState(0)
  const [issuer, setIssuer] = useState<BiomedicalIssuer | null>(null)
  const [template, setTemplate] = useState<BiomedicalTemplateInput | null>(null)
  const saveIssuer = useSaveBiomedicalIssuer(() => setIssuer(null))
  const saveTemplate = useSaveBiomedicalTemplate(() => setTemplate(null))

  const newTemplate = (issuerId: number): BiomedicalTemplateInput => ({
    issuerId,
    name: '',
    terms: {},
    validityDays: 30,
    paymentMethod: '',
    equipmentDeliveryTime: '',
    certificateDeliveryTime: '',
    isDefault: false,
    isActive: true
  })

  const patchTemplate = (changes: Partial<BiomedicalTemplateInput>) =>
    setTemplate((current) => (current ? { ...current, ...changes } : current))

  if (error) {
    return (
      <Container maxWidth='xl' sx={{ py: 3 }}>
        <Alert severity='error'>
          {getApiErrorMessage(error, 'No se pudo cargar la configuración.')}
        </Alert>
      </Container>
    )
  }
  if (!data) return <SignalLoader message='Cargando' />

  const currentTemplate = data.templates.find((t) => t.id === template?.id)

  return (
    <Container maxWidth='xl' sx={{ py: 3 }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate('/biomedical/quotes')}
        sx={{ mb: 1, color: 'text.secondary' }}
      >
        Volver a cotizaciones
      </Button>
      <LmsPageHeader
        title='Configuración de cotizaciones'
        subtitle='Empresas, plantillas de términos y consecutivo'
        icon={<SettingsOutlined />}
      />
      <Tabs
        value={tab}
        onChange={(_, value) => setTab(value)}
        sx={{ mb: 3 }}
        variant='scrollable'
      >
        <Tab label='Empresas' />
        <Tab label='Plantillas de términos' />
        <Tab label='Consecutivo' />
      </Tabs>

      {tab === 0 && (
        <Box sx={{ ...twoColumns, gap: 3 }}>
          {data.issuers.map((item) => {
            const missing = missingIssuerData(item)
            return (
              <Paper key={item.id} elevation={0} sx={cardSx}>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <Typography component='h2' variant='h6' fontWeight={700}>
                    {item.name}
                  </Typography>
                  {item.isDefault && (
                    <Chip size='small' color='success' label='Por defecto' />
                  )}
                </Box>
                <Typography variant='body2' color='text.secondary'>
                  {[item.legalName, item.nit && `NIT ${item.nit}`, item.city]
                    .filter(Boolean)
                    .join(' · ')}
                </Typography>
                {missing.length > 0 && (
                  <Alert severity='warning' sx={{ mt: 1.5 }}>
                    Falta: {missing.join(', ')}.
                  </Alert>
                )}
                <Button
                  startIcon={<Edit />}
                  sx={{ mt: 1.5, color: brand.ink }}
                  onClick={() => setIssuer(item)}
                >
                  Editar datos
                </Button>
              </Paper>
            )
          })}
        </Box>
      )}

      {tab === 1 && (
        <Box sx={{ display: 'grid', gap: 3 }}>
          {data.issuers.map((item) => {
            const templates = data.templates.filter(
              (t) => t.issuerId === item.id
            )
            return (
              <Paper key={item.id} elevation={0} sx={cardSx}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 1,
                    mb: 1
                  }}
                >
                  <Typography component='h2' variant='h6' fontWeight={700}>
                    {item.name}
                  </Typography>
                  <Button
                    startIcon={<Add />}
                    variant='contained'
                    sx={primarySx}
                    onClick={() => setTemplate(newTemplate(item.id))}
                  >
                    Nueva plantilla
                  </Button>
                </Box>
                {!templates.length && (
                  <Typography variant='body2' color='text.secondary'>
                    Sin plantillas. Crea una o copia la de otra empresa con
                    «Duplicar».
                  </Typography>
                )}
                {templates.map((row) => (
                  <Box
                    key={row.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1,
                      py: 1,
                      borderTop: `1px solid ${neutral.border}`
                    }}
                  >
                    <Typography sx={{ flexGrow: 1 }} fontWeight={600}>
                      {row.name}
                    </Typography>
                    {row.isDefault && (
                      <Chip size='small' color='success' label='Por defecto' />
                    )}
                    {!row.isActive && <Chip size='small' label='Inactiva' />}
                    <Button
                      startIcon={<Edit />}
                      sx={{ color: brand.ink }}
                      onClick={() => setTemplate({ ...row })}
                    >
                      Editar
                    </Button>
                    <Button
                      startIcon={<ContentCopy />}
                      sx={{ color: brand.ink }}
                      onClick={() => {
                        const { id: _id, ...copy } = row
                        setTemplate({
                          ...copy,
                          name: `${row.name} (copia)`,
                          isDefault: false,
                          isActive: true
                        })
                      }}
                    >
                      Duplicar
                    </Button>
                  </Box>
                ))}
              </Paper>
            )
          })}
        </Box>
      )}

      {tab === 2 && (
        <SequenceForm
          // Al guardar llega la configuración nueva y el formulario se rehace
          key={`${data.sequence.quotePrefix}${data.sequence.nextQuoteNumber}`}
          sequence={data.sequence}
        />
      )}

      <FormDialog
        open={Boolean(issuer)}
        title='Editar empresa'
        subtitle={issuer?.name}
        submitLabel='Guardar empresa'
        maxWidth='md'
        loading={saveIssuer.isLoading}
        submitDisabled={!issuer?.name.trim() || !issuer?.legalName.trim()}
        onClose={() => setIssuer(null)}
        onSubmit={() => {
          if (!issuer) return
          saveIssuer.mutate(issuer)
        }}
      >
        {issuer && (
          <>
            <Box sx={twoColumns}>
              {ISSUER_FIELDS.map(([field, label]) => (
                <TextField
                  key={field}
                  label={label}
                  value={(issuer[field] as string | null) ?? ''}
                  onChange={(event) =>
                    setIssuer({ ...issuer, [field]: event.target.value })
                  }
                />
              ))}
            </Box>
            <FormControlLabel
              sx={{ mt: 1 }}
              control={
                <Switch
                  checked={issuer.isDefault}
                  // Se cambia marcando otra empresa
                  disabled={data.issuers.some(
                    (i) => i.id === issuer.id && i.isDefault
                  )}
                  onChange={(event) =>
                    setIssuer({ ...issuer, isDefault: event.target.checked })
                  }
                />
              }
              label='Empresa por defecto en las cotizaciones nuevas'
            />
            <Alert severity='info' sx={{ mt: 1 }}>
              Las cotizaciones ya guardadas conservan los datos con los que se
              hicieron.
            </Alert>
          </>
        )}
      </FormDialog>

      <FormDialog
        open={Boolean(template)}
        title={template?.id ? 'Editar plantilla' : 'Nueva plantilla'}
        submitLabel='Guardar plantilla'
        maxWidth='md'
        loading={saveTemplate.isLoading}
        submitDisabled={!template?.name.trim()}
        onClose={() => setTemplate(null)}
        onSubmit={() => template && saveTemplate.mutate(template)}
      >
        {template && (
          <Box sx={{ display: 'grid', gap: 2 }}>
            <Box sx={twoColumns}>
              <TextField
                label='Nombre de la plantilla'
                value={template.name}
                onChange={(event) =>
                  patchTemplate({ name: event.target.value })
                }
              />
              <TextField
                select
                label='Empresa'
                value={template.issuerId}
                // Una plantilla guardada no cambia de empresa: se duplica
                disabled={Boolean(template.id)}
                onChange={(event) =>
                  patchTemplate({ issuerId: Number(event.target.value) })
                }
              >
                {data.issuers.map((item) => (
                  <MenuItem key={item.id} value={item.id}>
                    {item.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                type='number'
                label='Validez (días)'
                value={template.validityDays ?? ''}
                onChange={(event) =>
                  patchTemplate({
                    validityDays: event.target.value
                      ? Number(event.target.value)
                      : null
                  })
                }
              />
              {(
                [
                  ['paymentMethod', 'Forma de pago'],
                  ['equipmentDeliveryTime', 'Entrega de equipos'],
                  ['certificateDeliveryTime', 'Entrega de certificados']
                ] as const
              ).map(([field, label]) => (
                <TextField
                  key={field}
                  label={label}
                  value={template[field] ?? ''}
                  onChange={(event) =>
                    patchTemplate({ [field]: event.target.value })
                  }
                />
              ))}
            </Box>
            <TermsEditor
              key={template.id ?? 'new'}
              terms={template.terms}
              onChange={(terms) => patchTemplate({ terms })}
            />
            <Box>
              <FormControlLabel
                control={
                  <Switch
                    checked={template.isDefault}
                    disabled={currentTemplate?.isDefault}
                    onChange={(event) =>
                      patchTemplate({ isDefault: event.target.checked })
                    }
                  />
                }
                label='Por defecto de la empresa'
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={template.isActive}
                    disabled={template.isDefault}
                    onChange={(event) =>
                      patchTemplate({ isActive: event.target.checked })
                    }
                  />
                }
                label='Activa'
              />
            </Box>
          </Box>
        )}
      </FormDialog>
    </Container>
  )
}

export default BiomedicalSettingsPage
