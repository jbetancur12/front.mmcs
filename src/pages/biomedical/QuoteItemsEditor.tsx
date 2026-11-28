import {
  Autocomplete,
  Box,
  Button,
  IconButton,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import { Add, DeleteOutline, PlaylistAdd } from '@mui/icons-material'
import { ItemRow, newItemRow } from './quoteForm'
import type { BiomedicalService } from 'src/types/biomedical'
import {
  useBiomedicalServices,
  useSaveBiomedicalService
} from 'src/hooks/useBiomedical'
import { PERMISSIONS } from 'src/constants/permissions'
import { formatMoney, lineSubtotal } from 'src/utils/biomedical'
import { useCan } from 'src/utils/functions'
import { brand, neutral } from 'src/theme/designTokens'

interface QuoteItemsEditorProps {
  items: ItemRow[]
  onChange: (items: ItemRow[]) => void
}

const NUMBER_FIELDS = [
  { field: 'visits', label: 'Visitas', min: 1, step: 1 },
  { field: 'quantity', label: 'Cantidad', min: 1, step: 1 },
  { field: 'unitPrice', label: 'Precio unitario', min: 0, step: 1000 },
  { field: 'taxRate', label: 'IVA %', min: 0, step: 1 }
] as const

/** Líneas de la cotización: se eligen del catálogo o se escriben a mano. */
const QuoteItemsEditor = ({ items, onChange }: QuoteItemsEditorProps) => {
  const { data: services = [] } = useBiomedicalServices()
  const canManageServices = useCan(PERMISSIONS.BIOMEDICAL_SERVICE_MANAGE)
  const saveService = useSaveBiomedicalService()

  const update = (key: number, changes: Partial<ItemRow>) =>
    onChange(
      items.map((row) => (row.key === key ? { ...row, ...changes } : row))
    )

  const pickService = (key: number, service: BiomedicalService) =>
    update(key, {
      serviceId: service.id,
      description: service.name,
      unitPrice: String(Number(service.defaultUnitPrice)),
      taxRate: String(Number(service.defaultTaxRate))
    })

  const addToCatalog = async (row: ItemRow) => {
    try {
      const service = await saveService.mutateAsync({
        name: row.description.trim(),
        equipmentType: null,
        kind: 'preventive',
        defaultUnitPrice: Number(row.unitPrice) || 0,
        defaultTaxRate: Number(row.taxRate) || 0,
        isActive: true
      })
      update(row.key, { serviceId: service.id })
    } catch {
      // El motivo ya se mostró en el aviso del hook
    }
  }

  return (
    <Box sx={{ gridColumn: '1 / -1' }}>
      {items.map((row, index) => (
        <Box
          key={row.key}
          sx={{
            display: 'grid',
            gap: 1.5,
            alignItems: 'center',
            py: 1.5,
            borderBottom: `1px solid ${neutral.border}`,
            // El servicio va en su propia fila: junto al resumen no cabe todo en una
            gridTemplateColumns: {
              xs: 'repeat(2, minmax(0, 1fr))',
              md: '90px 90px minmax(0, 1fr) 80px minmax(0, 1fr) 80px'
            }
          }}
        >
          <Autocomplete
            freeSolo
            disableClearable
            options={services}
            sx={{ gridColumn: '1 / -1' }}
            getOptionLabel={(option) =>
              typeof option === 'string' ? option : option.name
            }
            inputValue={row.description}
            onInputChange={(_, value, reason) => {
              if (reason !== 'input') return
              // Al escribir distinto deja de ser el servicio del catálogo
              update(row.key, { description: value, serviceId: null })
            }}
            onChange={(_, value) => {
              if (typeof value !== 'string') pickService(row.key, value)
            }}
            renderOption={(props, option) => (
              <li {...props} key={option.id}>
                <Box sx={{ flexGrow: 1 }}>{option.name}</Box>
                <Typography variant='caption' color='text.secondary'>
                  {formatMoney(option.defaultUnitPrice)}
                </Typography>
              </li>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                size='small'
                label={`Servicio ${index + 1}`}
                placeholder='Busca en el catálogo o escribe'
              />
            )}
          />
          {NUMBER_FIELDS.map(({ field, label, min, step }) => (
            <TextField
              key={field}
              size='small'
              type='number'
              label={label}
              value={row[field]}
              onChange={(event) =>
                update(row.key, { [field]: event.target.value })
              }
              onWheel={(event) => (event.target as HTMLElement).blur()}
              inputProps={{ min, step }}
            />
          ))}
          <Typography
            variant='body2'
            fontWeight={600}
            sx={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
          >
            {formatMoney(lineSubtotal(row))}
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            {canManageServices && !row.serviceId && row.description.trim() && (
              <Tooltip title='Guardar en el catálogo'>
                <IconButton
                  size='small'
                  aria-label={`Guardar el ítem ${index + 1} en el catálogo`}
                  sx={{ color: brand.ink }}
                  disabled={saveService.isLoading}
                  onClick={() => addToCatalog(row)}
                >
                  <PlaylistAdd fontSize='small' />
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title='Quitar'>
              <IconButton
                size='small'
                color='error'
                aria-label={`Quitar el ítem ${index + 1}`}
                onClick={() =>
                  onChange(items.filter((item) => item.key !== row.key))
                }
              >
                <DeleteOutline fontSize='small' />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      ))}
      <Button
        startIcon={<Add />}
        sx={{ mt: 1.5, color: brand.ink }}
        onClick={() =>
          // Las visitas suelen ser las mismas en toda la oferta
          onChange([
            ...items,
            newItemRow({ visits: items[items.length - 1]?.visits ?? '1' })
          ])
        }
      >
        Agregar ítem
      </Button>
    </Box>
  )
}

export default QuoteItemsEditor
