import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { MRT_ColumnDef, MRT_Row } from 'material-react-table'
import {
  Box,
  Button,
  Chip,
  Container,
  FormControlLabel,
  IconButton,
  MenuItem,
  Switch,
  TextField,
  Tooltip
} from '@mui/material'
import {
  Add,
  ArrowBack,
  Edit,
  FileDownloadOutlined,
  Inventory2Outlined,
  UploadFileOutlined
} from '@mui/icons-material'
import LmsPageHeader from 'src/Components/lms/admin/LmsPageHeader'
import DataTable from 'src/Components/Common/DataTable'
import FormDialog from 'src/Components/Common/FormDialog'
import {
  BiomedicalServiceInput,
  useBiomedicalServices,
  useDownloadBiomedicalCatalog,
  useSaveBiomedicalService
} from 'src/hooks/useBiomedical'
import { BIOMEDICAL_SERVICE_KIND_LABELS } from 'src/constants/biomedical'
import { PERMISSIONS } from 'src/constants/permissions'
import { formatMoney } from 'src/utils/biomedical'
import { useCan } from 'src/utils/functions'
import type {
  BiomedicalService,
  BiomedicalServiceKind
} from 'src/types/biomedical'
import { brand, intent } from 'src/theme/designTokens'
import CatalogImportDialog from './CatalogImportDialog'

const EMPTY: BiomedicalServiceInput = {
  name: '',
  equipmentType: '',
  kind: 'preventive',
  defaultUnitPrice: '',
  defaultTaxRate: 19,
  isActive: true
}

const BiomedicalServicesPage = () => {
  const navigate = useNavigate()
  const canManage = useCan(PERMISSIONS.BIOMEDICAL_SERVICE_MANAGE)
  const { data = [], isLoading } = useBiomedicalServices(true)
  const [editing, setEditing] = useState<BiomedicalServiceInput | null>(null)
  const save = useSaveBiomedicalService(() => setEditing(null))
  const download = useDownloadBiomedicalCatalog()
  const [importing, setImporting] = useState(false)

  const columns = useMemo<MRT_ColumnDef<BiomedicalService>[]>(
    () => [
      { accessorKey: 'name', header: 'Servicio', size: 360 },
      {
        accessorKey: 'kind',
        header: 'Clase',
        size: 130,
        Cell: ({ row }: { row: MRT_Row<BiomedicalService> }) => (
          <>{BIOMEDICAL_SERVICE_KIND_LABELS[row.original.kind]}</>
        )
      },
      {
        accessorKey: 'defaultUnitPrice',
        header: 'Precio sugerido',
        size: 150,
        muiTableBodyCellProps: { align: 'right' },
        muiTableHeadCellProps: { align: 'right' },
        Cell: ({ row }: { row: MRT_Row<BiomedicalService> }) => (
          <>{formatMoney(row.original.defaultUnitPrice)}</>
        )
      },
      {
        accessorKey: 'isActive',
        header: 'Estado',
        size: 110,
        Cell: ({ row }: { row: MRT_Row<BiomedicalService> }) => (
          <Chip
            size='small'
            variant='outlined'
            label={row.original.isActive ? 'Activo' : 'Inactivo'}
            color={row.original.isActive ? 'success' : 'default'}
          />
        )
      }
    ],
    []
  )

  const patch = (changes: Partial<BiomedicalServiceInput>) =>
    setEditing((current) => (current ? { ...current, ...changes } : current))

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
        title='Catálogo de servicios'
        subtitle='Servicios de mantenimiento con su precio sugerido'
        icon={<Inventory2Outlined />}
        actions={
          canManage && (
            <>
              <Button
                variant='outlined'
                startIcon={<FileDownloadOutlined />}
                disabled={download.isLoading}
                onClick={() => download.mutate()}
              >
                Descargar Excel
              </Button>
              <Button
                variant='outlined'
                startIcon={<UploadFileOutlined />}
                onClick={() => setImporting(true)}
              >
                Cargar Excel
              </Button>
              <Button
                variant='contained'
                startIcon={<Add />}
                onClick={() => setEditing(EMPTY)}
                sx={{
                  bgcolor: brand.main,
                  '&:hover': { bgcolor: brand.hover }
                }}
              >
                Nuevo servicio
              </Button>
            </>
          )
        }
      />

      <DataTable
        columns={columns}
        data={data}
        state={{ isLoading }}
        itemLabel={['servicio', 'servicios']}
        searchPlaceholder='Buscar servicios'
        enableRowActions={canManage}
        getRowId={(row, index) => String(row.id ?? `row-${index}`)}
        renderRowActions={({ row }) => (
          <Tooltip title='Editar'>
            <IconButton
              size='small'
              aria-label={`Editar ${row.original.name}`}
              sx={{ color: intent.action }}
              onClick={() =>
                setEditing({
                  ...row.original,
                  defaultUnitPrice: Number(row.original.defaultUnitPrice),
                  defaultTaxRate: Number(row.original.defaultTaxRate)
                })
              }
            >
              <Edit fontSize='small' />
            </IconButton>
          </Tooltip>
        )}
      />

      <CatalogImportDialog
        open={importing}
        onClose={() => setImporting(false)}
      />

      <FormDialog
        open={Boolean(editing)}
        title={editing?.id ? 'Editar servicio' : 'Nuevo servicio'}
        submitLabel='Guardar servicio'
        maxWidth='sm'
        loading={save.isLoading}
        submitDisabled={
          !editing?.name.trim() || editing.defaultUnitPrice === ''
        }
        onClose={() => setEditing(null)}
        onSubmit={() => editing && save.mutate(editing)}
      >
        {editing && (
          <Box sx={{ display: 'grid', gap: 2, pt: 1 }}>
            <TextField
              label='Nombre como sale en la oferta'
              value={editing.name}
              onChange={(event) => patch({ name: event.target.value })}
              autoFocus
            />
            <TextField
              label='Tipo de equipo'
              value={editing.equipmentType ?? ''}
              onChange={(event) => patch({ equipmentType: event.target.value })}
            />
            <TextField
              select
              label='Clase'
              value={editing.kind}
              onChange={(event) =>
                patch({ kind: event.target.value as BiomedicalServiceKind })
              }
            >
              {Object.entries(BIOMEDICAL_SERVICE_KIND_LABELS).map(
                ([value, label]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                )
              )}
            </TextField>
            <TextField
              type='number'
              label='Precio sugerido'
              value={editing.defaultUnitPrice}
              onChange={(event) =>
                patch({ defaultUnitPrice: event.target.value })
              }
              inputProps={{ min: 0, step: 1000 }}
            />
            <TextField
              type='number'
              label='IVA %'
              value={editing.defaultTaxRate}
              onChange={(event) =>
                patch({ defaultTaxRate: event.target.value })
              }
              inputProps={{ min: 0, max: 100 }}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={editing.isActive}
                  onChange={(event) =>
                    patch({ isActive: event.target.checked })
                  }
                />
              }
              label='Activo (aparece al cotizar)'
            />
          </Box>
        )}
      </FormDialog>
    </Container>
  )
}

export default BiomedicalServicesPage
