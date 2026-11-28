import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import {
  CalibrationService,
  CalibrationServiceCut
} from '../../types/calibrationService'
import {
  buildCutBilling,
  buildCutClipboardTable,
  toPlainNumber
} from './cutBilling'
import { currencyFormatter } from './detail/calibrationServiceDetailUtils'
import { notify } from 'src/utils/notify'
import { brand, intent, neutral } from 'src/theme/designTokens'

interface CalibrationServiceCutItemsDialogProps {
  cut: CalibrationServiceCut | null
  service?: CalibrationService
  showPrices: boolean
  onClose: () => void
}

const copyText = async (text: string, message: string) => {
  try {
    await navigator.clipboard.writeText(text)
    notify.success(message)
  } catch {
    notify.error('No se pudo copiar. Selecciona el texto y cópialo.')
  }
}

/** Valor que se copia al hacer clic. */
const CopyValue = ({
  label,
  value,
  children,
  align = 'right'
}: {
  label: string
  value: string
  children: React.ReactNode
  align?: 'left' | 'right'
}) => (
  <ButtonBase
    onClick={() => void copyText(value, `${label}: copiado`)}
    aria-label={`Copiar ${label.toLowerCase()}: ${value}`}
    title={`Copiar ${label.toLowerCase()}`}
    sx={{
      font: 'inherit',
      textAlign: align,
      borderRadius: 1,
      px: 0.75,
      py: 0.25,
      mx: -0.75,
      '&:hover, &.Mui-focusVisible': { bgcolor: brand.soft }
    }}
  >
    {children}
  </ButtonBase>
)

/** Ítems de un corte como los necesita facturación: en orden, con valores y copiables. */
const CalibrationServiceCutItemsDialog = ({
  cut,
  service,
  showPrices,
  onClose
}: CalibrationServiceCutItemsDialogProps) => {
  const billing = cut ? buildCutBilling(cut, service) : null

  const money = (label: string, value: number) => (
    <CopyValue label={label} value={toPlainNumber(value)}>
      {currencyFormatter.format(value)}
    </CopyValue>
  )

  return (
    <Dialog
      open={!!cut}
      onClose={onClose}
      maxWidth={showPrices ? 'md' : 'sm'}
      fullWidth
    >
      <DialogTitle>
        Ítems del corte {cut?.cutCode}
        <Typography variant='body2' color='text.secondary'>
          Haz clic en un valor para copiarlo.
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ overflowX: 'auto' }}>
          <Table size='small'>
            <TableHead
              sx={{
                bgcolor: neutral.surfaceHead,
                '& .MuiTableCell-root': { fontWeight: 600 }
              }}
            >
              <TableRow>
                <TableCell>N.º</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell align='right'>Cant.</TableCell>
                {showPrices ? (
                  <>
                    <TableCell align='right'>Vr. unitario</TableCell>
                    <TableCell align='right'>IVA</TableCell>
                    <TableCell align='right'>Total</TableCell>
                  </>
                ) : null}
              </TableRow>
            </TableHead>
            <TableBody>
              {billing?.lines.map((line) => (
                <TableRow key={line.id} sx={{ verticalAlign: 'top' }}>
                  <TableCell sx={{ color: 'brand.ink', fontWeight: 700 }}>
                    {line.number ?? '-'}
                  </TableCell>
                  <TableCell sx={{ minWidth: 220 }}>
                    <CopyValue
                      label='Descripción'
                      value={line.name}
                      align='left'
                    >
                      <Typography variant='body2' fontWeight={500}>
                        {line.name}
                      </Typography>
                    </CopyValue>
                    {line.detail ? (
                      <Typography
                        variant='caption'
                        color='text.secondary'
                        sx={{ display: 'block', overflowWrap: 'anywhere' }}
                      >
                        {line.detail}
                      </Typography>
                    ) : null}
                  </TableCell>
                  <TableCell align='right'>
                    <CopyValue
                      label='Cantidad'
                      value={toPlainNumber(line.quantity)}
                    >
                      {line.quantity}
                    </CopyValue>
                  </TableCell>
                  {showPrices ? (
                    <>
                      <TableCell align='right' sx={{ whiteSpace: 'nowrap' }}>
                        {money('Valor unitario', line.unitPrice)}
                        {line.quotedUnitPrice !== undefined ? (
                          <Typography
                            variant='caption'
                            sx={{ display: 'block', color: intent.warningInk }}
                          >
                            Cambió por novedad. Cotizado:{' '}
                            {currencyFormatter.format(line.quotedUnitPrice)}
                          </Typography>
                        ) : null}
                      </TableCell>
                      <TableCell align='right'>{line.taxRate}%</TableCell>
                      <TableCell align='right' sx={{ whiteSpace: 'nowrap' }}>
                        {money('Total', line.total)}
                      </TableCell>
                    </>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
        {showPrices && billing ? (
          <Stack spacing={0.5} sx={{ mt: 2, ml: 'auto', maxWidth: 320 }}>
            {[
              { label: 'Subtotal', value: billing.subtotal },
              ...(billing.discount > 0
                ? [
                    {
                      label: `Descuento (${toPlainNumber(billing.discountRate)}%)`,
                      value: billing.discount
                    }
                  ]
                : []),
              { label: 'IVA', value: billing.tax },
              { label: 'Total', value: billing.total }
            ].map((row) => (
              <Stack
                key={row.label}
                direction='row'
                justifyContent='space-between'
                sx={{ fontWeight: row.label === 'Total' ? 700 : 400 }}
              >
                <span>{row.label}</span>
                {money(row.label, row.value)}
              </Stack>
            ))}
            {billing.discount > 0 ? (
              <Typography variant='caption' color='text.secondary'>
                Los totales por línea ya incluyen el descuento.
                {billing.isDiscountProrated
                  ? ' El descuento es un valor fijo del servicio, repartido en proporción a este corte.'
                  : ''}
              </Typography>
            ) : null}
          </Stack>
        ) : null}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cerrar</Button>
        <Button
          variant='contained'
          startIcon={<ContentCopyIcon />}
          onClick={() =>
            billing &&
            void copyText(
              buildCutClipboardTable(billing, showPrices),
              'Tabla copiada'
            )
          }
        >
          Copiar tabla
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default CalibrationServiceCutItemsDialog
