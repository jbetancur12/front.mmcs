import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'
import {
  ArrowBack,
  ContentCopy,
  Edit,
  MedicalServicesOutlined,
  PictureAsPdfOutlined
} from '@mui/icons-material'
import LmsPageHeader from 'src/Components/lms/admin/LmsPageHeader'
import FormDialog from 'src/Components/Common/FormDialog'
import SignalLoader from 'src/Components/Common/SignalLoader'
import {
  useBiomedicalQuote,
  useBiomedicalQuoteAction,
  useDownloadBiomedicalPdf,
  useDuplicateBiomedicalQuote
} from 'src/hooks/useBiomedical'
import WorkOrderCard from './WorkOrderCard'
import {
  BIOMEDICAL_ACTIONS,
  BIOMEDICAL_CHANNELS,
  BIOMEDICAL_EVENT_LABELS,
  BIOMEDICAL_STATUS
} from 'src/constants/biomedical'
import { PERMISSIONS } from 'src/constants/permissions'
import {
  formatMoney,
  formatQuoteDate,
  missingIssuerData
} from 'src/utils/biomedical'
import { useCan } from 'src/utils/functions'
import { getApiErrorMessage } from 'src/utils/apiError'
import type { BiomedicalQuoteAction } from 'src/types/biomedical'
import { brand, intent, neutral } from 'src/theme/designTokens'

const cardSx = {
  p: { xs: 2, md: 3 },
  borderRadius: '16px',
  border: `1px solid ${neutral.border}`,
  minWidth: 0
}

const Card = ({
  title,
  children
}: {
  title: string
  children: React.ReactNode
}) => (
  <Paper component='section' elevation={0} sx={cardSx}>
    <Typography component='h2' sx={{ fontSize: 17, fontWeight: 700, mb: 1.5 }}>
      {title}
    </Typography>
    {children}
  </Paper>
)

const Facts = ({ rows }: { rows: Array<[string, React.ReactNode]> }) => (
  <Box
    component='dl'
    sx={{
      m: 0,
      display: 'grid',
      gridTemplateColumns: 'minmax(110px, auto) minmax(0, 1fr)',
      columnGap: 2,
      rowGap: 0.75,
      '& dd': { m: 0, overflowWrap: 'anywhere' }
    }}
  >
    {rows
      .filter(([, value]) => value)
      .map(([label, value]) => (
        <Box key={label} sx={{ display: 'contents' }}>
          <Typography component='dt' variant='body2' color='text.secondary'>
            {label}
          </Typography>
          <Typography component='dd' variant='body2'>
            {value}
          </Typography>
        </Box>
      ))}
  </Box>
)

const BiomedicalQuoteDetailPage = () => {
  const { quoteId } = useParams<{ quoteId: string }>()
  const navigate = useNavigate()
  const canUpdate = useCan(PERMISSIONS.BIOMEDICAL_QUOTE_UPDATE)
  const canCreate = useCan(PERMISSIONS.BIOMEDICAL_QUOTE_CREATE)
  const canWorkflow = useCan(PERMISSIONS.BIOMEDICAL_QUOTE_WORKFLOW)
  const canPdf = useCan(PERMISSIONS.BIOMEDICAL_QUOTE_PDF)

  const { data: quote, error } = useBiomedicalQuote(quoteId)
  const [action, setAction] = useState<BiomedicalQuoteAction | null>(null)
  const [channel, setChannel] = useState('')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')

  const run = useBiomedicalQuoteAction(quoteId as string, () => setAction(null))
  const duplicate = useDuplicateBiomedicalQuote((copy) =>
    navigate(`/biomedical/quotes/${copy.id}`)
  )
  const pdf = useDownloadBiomedicalPdf()

  if (error) {
    return (
      <Container maxWidth='xl' sx={{ py: 3 }}>
        <Alert severity='error'>
          {getApiErrorMessage(error, 'No se pudo cargar la cotización.')}
        </Alert>
      </Container>
    )
  }
  if (!quote) return <SignalLoader message='Cargando' />

  const status = BIOMEDICAL_STATUS[quote.status]
  const actions = (
    Object.keys(BIOMEDICAL_ACTIONS) as BiomedicalQuoteAction[]
  ).filter((key) => BIOMEDICAL_ACTIONS[key].from.includes(quote.status))
  const missing = missingIssuerData(quote.issuerSnapshot)
  const asksChannel = action === 'approve' || action === 'reject'
  const asksNotes =
    action === 'reject' || action === 'request_changes' || action === 'cancel'
  const incomplete =
    (action === 'approve' && !channel) || (asksNotes && !notes.trim())

  const openAction = (next: BiomedicalQuoteAction) => {
    setChannel('')
    setReference('')
    setNotes('')
    setAction(next)
  }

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
        title={quote.quoteCode}
        subtitle={`${quote.customerSnapshot.name} · ${quote.issuerSnapshot.name}`}
        icon={<MedicalServicesOutlined />}
        actions={
          <>
            <Chip
              variant='outlined'
              label={
                quote.revision > 1
                  ? `${status.label} · revisión ${quote.revision}`
                  : status.label
              }
              color={status.color}
            />
            {canPdf && (
              <Button
                variant='outlined'
                startIcon={<PictureAsPdfOutlined />}
                disabled={pdf.isLoading}
                onClick={() => pdf.mutate(quote)}
              >
                Descargar PDF
              </Button>
            )}
            {canCreate && (
              <Button
                variant='outlined'
                startIcon={<ContentCopy />}
                disabled={duplicate.isLoading}
                onClick={() => duplicate.mutate(quote.id)}
              >
                Duplicar
              </Button>
            )}
            {canUpdate && quote.status === 'draft' && (
              <Button
                variant='contained'
                startIcon={<Edit />}
                onClick={() => navigate(`/biomedical/quotes/${quote.id}/edit`)}
                sx={{
                  bgcolor: brand.main,
                  '&:hover': { bgcolor: brand.hover }
                }}
              >
                Editar
              </Button>
            )}
          </>
        }
      />

      {missing.length > 0 && quote.status === 'draft' && (
        <Alert severity='info' sx={{ mb: 3 }}>
          El PDF saldrá sin estos datos de {quote.issuerSnapshot.name}:{' '}
          {missing.join(', ')}. Complétalos en Configuración y vuelve a guardar
          la cotización.
        </Alert>
      )}

      {canWorkflow && actions.length > 0 && (
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 3 }}>
          {actions.map((key) => (
            <Button
              key={key}
              variant='outlined'
              color={key === 'cancel' || key === 'reject' ? 'error' : 'primary'}
              onClick={() => openAction(key)}
            >
              {BIOMEDICAL_ACTIONS[key].label}
            </Button>
          ))}
        </Box>
      )}

      {/* Arriba, a la mano: aparece al aprobar y se conserva si luego se anula */}
      {(quote.status === 'approved' || quote.documents.length > 0) && (
        <WorkOrderCard quote={quote} />
      )}

      <Box
        sx={{
          display: 'grid',
          gap: 3,
          mb: 3,
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'repeat(2, minmax(0, 1fr))'
          }
        }}
      >
        <Card title='Cliente'>
          <Facts
            rows={[
              ['Nombre', quote.customerSnapshot.name],
              ['NIT', quote.customerSnapshot.identification],
              ['Sede', quote.customerSite],
              ['Dirección', quote.customerSnapshot.address],
              [
                'Ciudad',
                [quote.customerSnapshot.city, quote.customerSnapshot.department]
                  .filter(Boolean)
                  .join(', ')
              ],
              ['Teléfono', quote.customerSnapshot.phone],
              ['Correo', quote.customerSnapshot.email]
            ]}
          />
        </Card>
        <Card title='Condiciones'>
          <Facts
            rows={[
              ['Fecha', formatQuoteDate(quote.quoteDate)],
              [
                'Validez',
                quote.validityDays ? `${quote.validityDays} días` : null
              ],
              ['Forma de pago', quote.paymentMethod],
              ['Entrega de equipos', quote.equipmentDeliveryTime],
              ['Certificados', quote.certificateDeliveryTime],
              [
                'Elaboró',
                [quote.preparedByName, quote.preparedByRole]
                  .filter(Boolean)
                  .join(' · ')
              ],
              ['Notas internas', quote.internalNotes]
            ]}
          />
        </Card>
      </Box>

      <Box sx={{ display: 'grid', gap: 3 }}>
        <Card title='Servicios'>
          <TableContainer>
            <Table size='small'>
              <TableHead>
                <TableRow sx={{ bgcolor: neutral.surfaceHead }}>
                  <TableCell>#</TableCell>
                  <TableCell>Servicio</TableCell>
                  <TableCell align='right'>Visitas</TableCell>
                  <TableCell align='right'>Cantidad</TableCell>
                  <TableCell align='right'>Precio</TableCell>
                  <TableCell align='right'>IVA</TableCell>
                  <TableCell align='right'>Subtotal</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {quote.items.map((item, index) => (
                  <TableRow key={`${index}-${item.description}`}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell sx={{ minWidth: 220 }}>
                      {item.description}
                    </TableCell>
                    <TableCell align='right'>{item.visits}</TableCell>
                    <TableCell align='right'>{item.quantity}</TableCell>
                    <TableCell align='right'>
                      {formatMoney(item.unitPrice)}
                    </TableCell>
                    <TableCell align='right'>{Number(item.taxRate)}%</TableCell>
                    <TableCell align='right'>
                      {formatMoney(item.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ ml: 'auto', mt: 2, maxWidth: 340 }}>
            <Facts
              rows={[
                ['Total antes de IVA', formatMoney(quote.subtotal)],
                ['Descuento', formatMoney(quote.discountTotal)],
                ['IVA', formatMoney(quote.taxTotal)],
                [
                  'Gran total',
                  <Box
                    component='strong'
                    key='total'
                    sx={{ color: brand.ink, fontSize: 18 }}
                  >
                    {formatMoney(quote.grandTotal)}
                  </Box>
                ]
              ]}
            />
          </Box>
        </Card>

        <Card title='Historial'>
          <Box component='ol' sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {quote.events.map((event) => (
              <Box
                component='li'
                key={event.id}
                sx={{
                  py: 1,
                  pl: 2,
                  borderLeft: `3px solid ${
                    event.type === 'reject' || event.type === 'cancel'
                      ? intent.danger
                      : brand.main
                  }`,
                  mb: 1
                }}
              >
                <Typography variant='body2' fontWeight={600}>
                  {BIOMEDICAL_EVENT_LABELS[event.type] ?? event.type}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  {new Date(event.createdAt).toLocaleString('es-CO')} ·{' '}
                  {event.userName} · revisión {event.revision}
                </Typography>
                {(event.channel || event.reference || event.notes) && (
                  <Typography variant='body2'>
                    {[event.channel, event.reference, event.notes]
                      .filter(Boolean)
                      .join(' · ')}
                  </Typography>
                )}
              </Box>
            ))}
          </Box>
        </Card>
      </Box>

      <FormDialog
        open={Boolean(action)}
        title={action ? BIOMEDICAL_ACTIONS[action].label : ''}
        subtitle={quote.quoteCode}
        submitLabel={action ? BIOMEDICAL_ACTIONS[action].label : ''}
        loading={run.isLoading}
        submitDisabled={incomplete}
        onClose={() => setAction(null)}
        onSubmit={() =>
          action && run.mutate({ action, channel, reference, notes })
        }
      >
        <Box sx={{ display: 'grid', gap: 2 }}>
          <Typography variant='body2' color='text.secondary'>
            {action ? BIOMEDICAL_ACTIONS[action].help : ''}
          </Typography>
          {asksChannel && (
            <>
              <TextField
                select
                label={action === 'approve' ? 'Canal (obligatorio)' : 'Canal'}
                value={channel}
                onChange={(event) => setChannel(event.target.value)}
              >
                {BIOMEDICAL_CHANNELS.map((item) => (
                  <MenuItem key={item} value={item}>
                    {item}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label='Referencia (orden de compra, correo...)'
                value={reference}
                onChange={(event) => setReference(event.target.value)}
              />
            </>
          )}
          <TextField
            label={asksNotes ? 'Motivo (obligatorio)' : 'Nota'}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            multiline
            minRows={2}
          />
        </Box>
      </FormDialog>
    </Container>
  )
}

export default BiomedicalQuoteDetailPage
