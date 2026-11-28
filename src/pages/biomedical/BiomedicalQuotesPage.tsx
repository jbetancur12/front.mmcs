import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { MRT_ColumnDef, MRT_Row } from 'material-react-table'
import {
  Box,
  Button,
  Chip,
  Container,
  IconButton,
  MenuItem,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import {
  Add,
  CheckCircleOutline,
  EditNote,
  HighlightOff,
  Inventory2Outlined,
  MedicalServicesOutlined,
  PictureAsPdfOutlined,
  SendOutlined,
  SettingsOutlined,
  VisibilityOutlined
} from '@mui/icons-material'
import LmsPageHeader from 'src/Components/lms/admin/LmsPageHeader'
import LmsStatCard, { LmsStatTone } from 'src/Components/lms/admin/LmsStatCard'
import DataTable from 'src/Components/Common/DataTable'
import {
  useBiomedicalOptions,
  useBiomedicalQuotes,
  useDownloadBiomedicalPdf
} from 'src/hooks/useBiomedical'
import { BIOMEDICAL_STATUS } from 'src/constants/biomedical'
import { PERMISSIONS } from 'src/constants/permissions'
import { formatMoney, formatQuoteDate } from 'src/utils/biomedical'
import { useCan } from 'src/utils/functions'
import { getApiErrorMessage } from 'src/utils/apiError'
import type {
  BiomedicalQuoteStatus,
  BiomedicalQuoteSummary
} from 'src/types/biomedical'
import { brand, intent } from 'src/theme/designTokens'

const STAT_CARDS: Array<{
  status: BiomedicalQuoteStatus
  label: string
  tone: LmsStatTone
  icon: React.ReactElement
}> = [
  { status: 'draft', label: 'Borradores', tone: 'orange', icon: <EditNote /> },
  { status: 'sent', label: 'Enviadas', tone: 'blue', icon: <SendOutlined /> },
  {
    status: 'approved',
    label: 'Aprobadas',
    tone: 'green',
    icon: <CheckCircleOutline />
  },
  {
    status: 'rejected',
    label: 'Rechazadas',
    tone: 'red',
    icon: <HighlightOff />
  }
]

const PAGE_SIZE = 20

const BiomedicalQuotesPage = () => {
  const navigate = useNavigate()
  const canCreate = useCan(PERMISSIONS.BIOMEDICAL_QUOTE_CREATE)
  const canPdf = useCan(PERMISSIONS.BIOMEDICAL_QUOTE_PDF)
  const canSeeServices = useCan(PERMISSIONS.BIOMEDICAL_SERVICE_VIEW)
  const canConfigure = useCan(PERMISSIONS.BIOMEDICAL_CONFIG_MANAGE)

  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<BiomedicalQuoteStatus | ''>('')
  const [issuerId, setIssuerId] = useState(0)

  const { data: options } = useBiomedicalOptions()
  const { data, isLoading, error } = useBiomedicalQuotes({
    page: page + 1,
    limit: PAGE_SIZE,
    search: search || undefined,
    status: status || undefined,
    issuerId: issuerId || undefined
  })
  const pdf = useDownloadBiomedicalPdf()

  const columns = useMemo<MRT_ColumnDef<BiomedicalQuoteSummary>[]>(
    () => [
      {
        accessorKey: 'quoteCode',
        header: 'Oferta',
        size: 150,
        Cell: ({ row }: { row: MRT_Row<BiomedicalQuoteSummary> }) => (
          <Box>
            <Typography variant='body2' fontWeight={600}>
              {row.original.quoteCode}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              {formatQuoteDate(row.original.quoteDate)}
              {row.original.revision > 1 &&
                ` · revisión ${row.original.revision}`}
            </Typography>
          </Box>
        )
      },
      {
        id: 'customer',
        header: 'Cliente',
        size: 320,
        Cell: ({ row }: { row: MRT_Row<BiomedicalQuoteSummary> }) => (
          <Box>
            <Typography variant='body2'>
              {row.original.customerSnapshot.name}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              {[
                row.original.customerSnapshot.identification,
                row.original.customerSite
              ]
                .filter(Boolean)
                .join(' · ')}
            </Typography>
          </Box>
        )
      },
      {
        id: 'issuer',
        header: 'Empresa',
        size: 150,
        Cell: ({ row }: { row: MRT_Row<BiomedicalQuoteSummary> }) => (
          <>{row.original.issuerSnapshot.name}</>
        )
      },
      {
        accessorKey: 'grandTotal',
        header: 'Total',
        size: 140,
        muiTableBodyCellProps: { align: 'right' },
        muiTableHeadCellProps: { align: 'right' },
        Cell: ({ row }: { row: MRT_Row<BiomedicalQuoteSummary> }) => (
          <>{formatMoney(row.original.grandTotal)}</>
        )
      },
      {
        accessorKey: 'status',
        header: 'Estado',
        size: 120,
        Cell: ({ row }: { row: MRT_Row<BiomedicalQuoteSummary> }) => (
          <Chip
            size='small'
            variant='outlined'
            label={BIOMEDICAL_STATUS[row.original.status].label}
            color={BIOMEDICAL_STATUS[row.original.status].color}
          />
        )
      }
    ],
    []
  )

  return (
    <Container maxWidth='xl' sx={{ py: 3 }}>
      <LmsPageHeader
        title='Cotizaciones de mantenimiento'
        subtitle='Ofertas de mantenimiento de equipos biomédicos'
        icon={<MedicalServicesOutlined />}
        actions={
          <>
            {canSeeServices && (
              <Button
                variant='outlined'
                startIcon={<Inventory2Outlined />}
                onClick={() => navigate('/biomedical/services')}
              >
                Catálogo
              </Button>
            )}
            {canConfigure && (
              <Button
                variant='outlined'
                startIcon={<SettingsOutlined />}
                onClick={() => navigate('/biomedical/settings')}
              >
                Configuración
              </Button>
            )}
            {canCreate && (
              <Button
                variant='contained'
                startIcon={<Add />}
                onClick={() => navigate('/biomedical/quotes/new')}
                sx={{
                  bgcolor: brand.main,
                  '&:hover': { bgcolor: brand.hover }
                }}
              >
                Nueva cotización
              </Button>
            )}
          </>
        }
      />

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          mb: 3,
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(4, minmax(0, 1fr))'
          }
        }}
      >
        {STAT_CARDS.map((card) => (
          <LmsStatCard
            key={card.status}
            label={card.label}
            value={data?.statusCounts[card.status] ?? 0}
            icon={card.icon}
            tone={card.tone}
            active={status === card.status}
            onClick={() => {
              setStatus(status === card.status ? '' : card.status)
              setPage(0)
            }}
          />
        ))}
      </Box>

      <DataTable
        columns={columns}
        data={data?.data ?? []}
        itemLabel={['cotización', 'cotizaciones']}
        searchPlaceholder='Buscar por número, cliente o NIT'
        manualPagination
        manualFiltering
        enableColumnFilters={false}
        enableSorting={false}
        rowCount={data?.pagination.total ?? 0}
        state={{
          isLoading,
          pagination: { pageIndex: page, pageSize: PAGE_SIZE },
          globalFilter: search
        }}
        onPaginationChange={(updater) => {
          const current = { pageIndex: page, pageSize: PAGE_SIZE }
          const next =
            typeof updater === 'function' ? updater(current) : updater
          setPage(next.pageIndex)
        }}
        onGlobalFilterChange={(value) => {
          setSearch(value ?? '')
          setPage(0)
        }}
        muiTablePaginationProps={{ rowsPerPageOptions: [PAGE_SIZE] }}
        renderTopToolbarCustomActions={() => (
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <TextField
              select
              size='small'
              label='Empresa'
              value={issuerId}
              onChange={(event) => {
                setIssuerId(Number(event.target.value))
                setPage(0)
              }}
              sx={{ minWidth: 190 }}
            >
              <MenuItem value={0}>Todas</MenuItem>
              {options?.issuers.map((issuer) => (
                <MenuItem key={issuer.id} value={issuer.id}>
                  {issuer.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size='small'
              label='Estado'
              value={status || 'all'}
              onChange={(event) => {
                const value = event.target.value
                setStatus(
                  value === 'all' ? '' : (value as BiomedicalQuoteStatus)
                )
                setPage(0)
              }}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value='all'>Todos</MenuItem>
              {Object.entries(BIOMEDICAL_STATUS).map(([value, meta]) => (
                <MenuItem key={value} value={value}>
                  {meta.label}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        )}
        enableRowActions
        getRowId={(row, index) => String(row.id ?? `row-${index}`)}
        renderRowActions={({ row }) => (
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <Tooltip title='Ver'>
              <IconButton
                size='small'
                aria-label={`Ver ${row.original.quoteCode}`}
                sx={{ color: brand.ink }}
                onClick={() =>
                  navigate(`/biomedical/quotes/${row.original.id}`)
                }
              >
                <VisibilityOutlined fontSize='small' />
              </IconButton>
            </Tooltip>
            {canPdf && (
              <Tooltip title='Descargar PDF'>
                <IconButton
                  size='small'
                  aria-label={`Descargar PDF de ${row.original.quoteCode}`}
                  sx={{ color: intent.action }}
                  disabled={pdf.isLoading}
                  onClick={() => pdf.mutate(row.original)}
                >
                  <PictureAsPdfOutlined fontSize='small' />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        )}
        renderEmptyRowsFallback={() => (
          <Box sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>
            {error
              ? getApiErrorMessage(
                  error,
                  'No se pudieron cargar las cotizaciones.'
                )
              : 'No hay cotizaciones'}
          </Box>
        )}
      />
    </Container>
  )
}

export default BiomedicalQuotesPage
