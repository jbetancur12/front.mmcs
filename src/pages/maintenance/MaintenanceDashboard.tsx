import { getApiErrorReason } from 'src/utils/apiError'
import React, { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfirmDialog from 'src/Components/Common/ConfirmDialog'
import FormDialog from 'src/Components/Common/FormDialog'
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  IconButton,
  Tooltip,
  Button,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Avatar,
  Alert,
  Pagination,
  AlertTitle,
  LinearProgress,
  useMediaQuery,
  useTheme
} from '@mui/material'
import {
  Dashboard,
  Assignment,
  Build,
  CheckCircle,
  TrendingUp,
  Refresh,
  Add,
  FilterList,
  Help,
  Science,
  Assessment,
  Search
} from '@mui/icons-material'
import {
  useMaintenanceStats,
  useMaintenanceTickets,
  useMaintenanceTechnicians,
  useTechnicianByEmail,
  useUpdateMaintenanceTicket,
  useUpdateMaintenanceTechnician,
  useDeleteMaintenanceTicket,
  useUploadMaintenanceFiles,
  useMaintenanceTechnicalReport,
  useUpsertMaintenanceTechnicalReport,
  useGenerateTechnicalReport
} from '../../hooks/useMaintenance'
import {
  MaintenanceFilters,
  MaintenanceStatus,
  MaintenancePriority,
  MaintenanceTicket,
  MaintenanceUpdateRequest,
  MaintenanceTechnicalReportRequest
} from '../../types/maintenance'
import MaintenanceTicketsTable from '../../Components/Maintenance/MaintenanceTicketsTable'
import MaintenanceTicketMobileCard from '../../Components/Maintenance/MaintenanceTicketMobileCard'
import MaintenanceFiltersComponent from '../../Components/Maintenance/MaintenanceFilters'
import MaintenanceStatusBadge from '../../Components/Maintenance/MaintenanceStatusBadge'
import MaintenancePriorityBadge from '../../Components/Maintenance/MaintenancePriorityBadge'
import LmsPageHeader from 'src/Components/lms/admin/LmsPageHeader'
import LmsStatCard from 'src/Components/lms/admin/LmsStatCard'
import { MaintenanceIndicatorsStrip } from 'src/Components/Common/QuotationIndicatorsStrip'
import StatCardSkeleton from '../../Components/Maintenance/StatCardSkeleton'
import TicketCardSkeleton from '../../Components/Maintenance/TicketCardSkeleton'
import useMaintenanceWebSocket from '../../hooks/useMaintenanceWebSocket'
import useAxiosPrivate from '../../utils/use-axios-private'
import { useStore } from '@nanostores/react'
import { userStore } from '../../store/userStore'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import NewMaintenanceRequestDialog from '../../Components/Maintenance/NewMaintenanceRequestDialog'
import KeyboardShortcutsHelp from '../../Components/Maintenance/KeyboardShortcutsHelp'
import CompletionCostsDialog from '../../Components/Maintenance/CompletionCostsDialog'
import MaintenanceTechnicalReportDialog from '../../Components/Maintenance/MaintenanceTechnicalReportDialog'
import { maintenanceSignaturesEnabled } from '../../features/maintenanceFlags'
import type {
  CompletionCost,
  CompletionPhotoInput,
  CompletionSignaturesResult
} from '../../Components/Maintenance/CompletionCostsDialog'

import { PERMISSIONS } from 'src/constants/permissions'
import { useCan } from '@utils/functions'
import { notify } from 'src/utils/notify'
import { logger } from 'src/utils/logger'
import { brand, neutral, withAlpha } from 'src/theme/designTokens'
import { getTechnicalReportCompletion } from '../../Components/Maintenance/technicalReportCompletion'

const isDefaultStatusFilter = (
  status: MaintenanceStatus[] | undefined,
  defaults: MaintenanceStatus[]
) =>
  Boolean(status) &&
  status!.length === defaults.length &&
  defaults.every((item) => status!.includes(item))

const DEFAULT_STATUS_FILTER = Object.values(MaintenanceStatus).filter(
  (status) => status !== MaintenanceStatus.COMPLETED
)

/**
 * MaintenanceDashboard component provides an admin interface for managing maintenance tickets
 * Includes statistics, ticket management, and real-time updates
 */
const MaintenanceDashboard: React.FC = () => {
  useAxiosPrivate() // Initialize axios interceptors for automatic token refresh
  const navigate = useNavigate()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  // Tarjetas en vez de tabla hasta el ancho medio: la tabla corta columnas por debajo de 900 px
  const useCards = useMediaQuery(theme.breakpoints.down('md'))
  const $userStore = useStore(userStore)
  // Por defecto, no mostrar los tickets completados
  const [filters, setFilters] = useState<MaintenanceFilters>({
    status: DEFAULT_STATUS_FILTER
  })
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const [mobileSearch, setMobileSearch] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        (prev.search || '') === mobileSearch.trim()
          ? prev
          : { ...prev, search: mobileSearch.trim() || undefined }
      )
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [mobileSearch])
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [selectedTicket, setSelectedTicket] =
    useState<MaintenanceTicket | null>(null)
  const [editData, setEditData] = useState<MaintenanceUpdateRequest>({})
  const [costsDialogOpen, setCostsDialogOpen] = useState(false)
  const [technicalReportDialogOpen, setTechnicalReportDialogOpen] =
    useState(false)
  const [shortcutsHelpOpen, setShortcutsHelpOpen] = useState(false)
  const [newRequestOpen, setNewRequestOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [ticketToDelete, setTicketToDelete] =
    useState<MaintenanceTicket | null>(null)

  const limit = 12
  const surfaceSx = {
    backgroundColor: neutral.surface,
    borderRadius: '14px',
    border: `1px solid ${neutral.border}`,
    boxShadow: `0 1px 3px ${withAlpha(neutral.text, 0.08)}`
  }

  const showToast = (
    message: string,
    severity: 'success' | 'error' | 'warning' | 'info'
  ) => {
    notify[severity](message)
  }

  // Check user permissions
  // Sin alcance total sobre los tickets (capacidad), solo se ven y operan los asignados a uno mismo
  const isTechnician = !useCan(PERMISSIONS.MAINTENANCE_TICKET_MANAGE_ALL)
  const canListTechnicians = useCan(PERMISSIONS.MAINTENANCE_TECHNICIAN_LIST)
  const canViewAnalytics = useCan(PERMISSIONS.MAINTENANCE_ANALYTICS_VIEW)
  const canCreateTickets = useCan(PERMISSIONS.MAINTENANCE_TICKET_CREATE)
  const canDeleteTickets = useCan(PERMISSIONS.MAINTENANCE_TICKET_DELETE)
  // Solo se puede eliminar lo que aún no empezó o se canceló
  const canDeleteTicket = (ticket: MaintenanceTicket) =>
    canDeleteTickets &&
    [
      MaintenanceStatus.PENDING,
      MaintenanceStatus.ASSIGNED,
      MaintenanceStatus.CANCELLED
    ].includes(ticket.status as MaintenanceStatus)

  // Correo del técnico en sesión (solo aplica si el usuario es técnico)
  const currentTechnicianEmail = useMemo(() => {
    if (!isTechnician) return null
    return $userStore.email
  }, [isTechnician, $userStore.email])

  // Con texto en el buscador, o con «Solo con pendientes», se recorren todos los estados (si no, un ticket
  // completado no aparece por su número); solo se respeta el estado si la persona lo cambió a mano
  const searchOverridesStatus =
    (Boolean(filters.search?.trim()) || Boolean(filters.hasPending)) &&
    isDefaultStatusFilter(filters.status, DEFAULT_STATUS_FILTER)

  const queryFilters = useMemo(
    () => (searchOverridesStatus ? { ...filters, status: undefined } : filters),
    [filters, searchOverridesStatus]
  )

  // Un técnico solo ve los tickets asignados a él
  const technicianFilters = useMemo(() => {
    if (!isTechnician || !currentTechnicianEmail) return queryFilters

    return {
      ...queryFilters,
      assignedTechnicianEmail: currentTechnicianEmail
    }
  }, [queryFilters, isTechnician, currentTechnicianEmail])

  // Filter allowed statuses for technicians (they can't change to 'new' or 'assigned')
  const allowedStatuses = useMemo(() => {
    if (!isTechnician) return Object.values(MaintenanceStatus)

    return [
      MaintenanceStatus.IN_PROGRESS,
      MaintenanceStatus.ON_HOLD,
      MaintenanceStatus.WAITING_PARTS,
      MaintenanceStatus.WAITING_CUSTOMER,
      MaintenanceStatus.COMPLETED
    ]
  }, [isTechnician])

  // API hooks
  const {
    data: stats,
    isLoading: statsLoading,
    refetch: refetchStats
  } = useMaintenanceStats(currentTechnicianEmail)
  const {
    data: ticketsData,
    isLoading: ticketsLoading,
    refetch: refetchTickets
  } = useMaintenanceTickets(technicianFilters, page, limit)
  const { data: currentTechnician } = useTechnicianByEmail(
    currentTechnicianEmail || ''
  )
  const {
    data: technicalReport,
    isLoading: technicalReportLoading,
    refetch: refetchTechnicalReport
  } = useMaintenanceTechnicalReport(
    selectedTicket?.status === MaintenanceStatus.COMPLETED && selectedTicket?.id
      ? selectedTicket.id
      : ''
  )
  // Only admins can access technicians list
  const { data: technicians } = useMaintenanceTechnicians(canListTechnicians)
  const updateTicketMutation = useUpdateMaintenanceTicket()
  const updateTechnicianMutation = useUpdateMaintenanceTechnician()
  const deleteTicketMutation = useDeleteMaintenanceTicket()
  const uploadFilesMutation = useUploadMaintenanceFiles()
  const upsertTechnicalReportMutation = useUpsertMaintenanceTechnicalReport()
  const generateTechnicalReportMutation = useGenerateTechnicalReport()

  const avgResolutionTimeDisplay = useMemo(() => {
    const value = stats?.metrics?.avgResolutionTimeHours || 0
    if (value >= 24) {
      const days = value / 24
      return days >= 10 ? `${Math.round(days)}d` : `${days.toFixed(1)}d`
    }
    return value >= 10 ? `${Math.round(value)}h` : `${value.toFixed(1)}h`
  }, [stats?.metrics?.avgResolutionTimeHours])

  const technicalReportCompletion = useMemo(
    () => getTechnicalReportCompletion(technicalReport),
    [technicalReport]
  )

  // WebSocket for real-time updates
  useMaintenanceWebSocket({
    onTicketUpdate: () => {
      refetchTickets()
      refetchStats()
    },
    onNotification: () => {
      // Sin acciones: el panel solo se refresca con onTicketUpdate
    }
  })

  // Atajos de teclado
  useKeyboardShortcuts({
    onShowHelp: () => {
      setShortcutsHelpOpen(true)
    },
    onCloseModal: () => {
      if (editDialogOpen) {
        setEditDialogOpen(false)
      } else if (shortcutsHelpOpen) {
        setShortcutsHelpOpen(false)
      }
    },
    enabled: true
  })

  // Equipment types for filters (this could come from an API)
  const equipmentTypes = useMemo(() => {
    if (!ticketsData?.tickets) return []
    const types = new Set(ticketsData.tickets.map((t) => t.equipmentType))
    return Array.from(types)
  }, [ticketsData?.tickets])

  // Ordenar tickets por prioridad (urgente -> alta -> media -> baja) y luego por fecha de creación (más antiguos primero)
  const sortedTickets = useMemo(() => {
    if (!ticketsData?.tickets) return []

    const priorityOrder = {
      [MaintenancePriority.URGENT]: 4,
      [MaintenancePriority.HIGH]: 3,
      [MaintenancePriority.MEDIUM]: 2,
      [MaintenancePriority.LOW]: 1
    }

    return [...ticketsData.tickets].sort((a, b) => {
      // Primero ordenar por prioridad (más alta primero)
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority]
      if (priorityDiff !== 0) {
        return priorityDiff
      }

      // If priorities are the same, sort by creation date (oldest first)
      const dateA = new Date(a.createdAt).getTime()
      const dateB = new Date(b.createdAt).getTime()
      return dateA - dateB
    })
  }, [ticketsData?.tickets])

  const handleEditTicket = (ticket: MaintenanceTicket) => {
    if (maintenanceSignaturesEnabled && ticket.customerSignatureData) {
      showToast(
        'Este ticket ya fue firmado por el cliente y su contenido técnico quedó bloqueado',
        'warning'
      )
      return
    }

    if (
      isTechnician &&
      ticket.assignedTechnician?.email !== $userStore.email &&
      Number(ticket.assignedTechnician?.id) !== Number(currentTechnician?.id)
    ) {
      showToast('Solo puedes editar tickets asignados a tu usuario', 'warning')
      return
    }

    setSelectedTicket(ticket)
    setEditData({
      status: ticket.status,
      assignedTechnician: ticket.assignedTechnicianId || '',
      scheduledDate: ticket.scheduledDate || '',
      equipmentType: ticket.equipmentType || '',
      equipmentBrand: ticket.equipmentBrand || '',
      equipmentModel: ticket.equipmentModel || '',
      equipmentSerial: ticket.equipmentSerial || '',
      location: ticket.location || '',
      priority: ticket.priority,
      intakePhysicalCondition: ticket.intakePhysicalCondition || '',
      receivedAccessories: ticket.receivedAccessories || ''
    })
    setEditDialogOpen(true)
  }

  const handleSaveEdit = async () => {
    if (!selectedTicket) return

    // Check if changing to COMPLETED status
    if (
      editData.status === MaintenanceStatus.COMPLETED &&
      selectedTicket.status !== MaintenanceStatus.COMPLETED
    ) {
      // Open costs dialog instead of saving directly
      setCostsDialogOpen(true)
      return
    }

    try {
      await updateTicketMutation.mutateAsync({
        id: selectedTicket.id,
        data: editData
      })
      // Refresh tickets to ensure proper re-ordering after priority/status changes
      refetchTickets()
      refetchStats()
      setEditDialogOpen(false)
      setSelectedTicket(null)
      setEditData({})
      showToast('Ticket actualizado exitosamente', 'success')
    } catch (error: unknown) {
      logger.error('Error updating ticket:', error)
      const errorMessage =
        getApiErrorReason(error) || 'Error al actualizar el ticket'
      showToast(errorMessage, 'error')
    }
  }

  const handleCompleteWithCosts = async (
    workPerformed: string,
    technicianWorkMinutes: number,
    costs: CompletionCost[],
    completionPhotos: CompletionPhotoInput[],
    technicianSignature: CompletionSignaturesResult
  ) => {
    if (!selectedTicket) return

    try {
      const targetTechnicianId =
        currentTechnician?.id || selectedTicket.assignedTechnician?.id

      if (
        technicianSignature.saveTechnicianSignature &&
        targetTechnicianId &&
        technicianSignature.technicianSignatureData
      ) {
        await updateTechnicianMutation.mutateAsync({
          id: targetTechnicianId,
          data: {
            signatureData: technicianSignature.technicianSignatureData
          }
        })
      }

      const completionPayload = isTechnician
        ? {
            status: MaintenanceStatus.COMPLETED,
            workPerformed,
            technicianWorkMinutes,
            costs: costs.map((cost) => ({
              ...cost,
              amount: Number(cost.amount)
            })),
            technicianSignatureData: maintenanceSignaturesEnabled
              ? technicianSignature.technicianSignatureData ||
                selectedTicket.technicianSignatureData ||
                currentTechnician?.signatureData ||
                selectedTicket.assignedTechnician?.signatureData ||
                null
              : null
          }
        : {
            ...editData,
            status: MaintenanceStatus.COMPLETED,
            workPerformed,
            technicianWorkMinutes,
            costs: costs.map((cost) => ({
              ...cost,
              amount: Number(cost.amount)
            })),
            technicianSignatureData: maintenanceSignaturesEnabled
              ? technicianSignature.technicianSignatureData ||
                selectedTicket.technicianSignatureData ||
                selectedTicket.assignedTechnician?.signatureData ||
                null
              : null
          }

      await updateTicketMutation.mutateAsync({
        id: selectedTicket.id,
        data: {
          ...completionPayload,
          ...technicianSignature.customerSignature
        }
      })
      if (completionPhotos.length > 0) {
        await Promise.all(
          completionPhotos.map((photo) =>
            uploadFilesMutation.mutateAsync({
              ticketId: selectedTicket.id,
              files: [photo.file],
              category: 'repair_photo',
              description:
                photo.description?.trim() ||
                'Evidencia fotográfica del servicio completado',
              isPublic: false
            })
          )
        )
      }
      setCostsDialogOpen(false)
      setEditDialogOpen(false)
      // El reporte técnico se ofrece de una vez; si se cierra, queda en el ticket
      setSelectedTicket({
        ...selectedTicket,
        status: MaintenanceStatus.COMPLETED
      })
      setTechnicalReportDialogOpen(true)
      setEditData({})
      refetchTickets()
      refetchStats()
      showToast(
        completionPhotos.length > 0
          ? 'Ticket completado y fotos adjuntadas exitosamente'
          : 'Ticket completado exitosamente',
        'success'
      )
    } catch (error: unknown) {
      logger.error('Error completing ticket:', error)
      const errorMessage =
        getApiErrorReason(error) || 'Error al completar el ticket'
      showToast(errorMessage, 'error')
      throw error
    }
  }

  const handleViewTicket = (ticket: MaintenanceTicket) => {
    // Navigate to ticket details page using React Router
    navigate(`/maintenance/tickets/${ticket.id}`)
  }

  const handleOpenTechnicalReport = (ticket: MaintenanceTicket) => {
    // Con firma del cliente el reporte aún admite su primer guardado
    if (
      maintenanceSignaturesEnabled &&
      ticket.customerSignatureData &&
      ticket.id === selectedTicket?.id &&
      technicalReport?.updatedAt
    ) {
      showToast(
        'El reporte técnico ya no puede editarse después de la firma del cliente',
        'warning'
      )
      return
    }
    setSelectedTicket(ticket)
    setTechnicalReportDialogOpen(true)
  }

  const handleSaveTechnicalReport = async (
    reportData: MaintenanceTechnicalReportRequest
  ) => {
    if (!selectedTicket?.id) return

    try {
      await upsertTechnicalReportMutation.mutateAsync({
        ticketId: selectedTicket.id,
        data: reportData
      })
      await refetchTechnicalReport()
      refetchTickets()
      refetchStats()
      showToast('Reporte técnico guardado exitosamente', 'success')
    } catch (error: unknown) {
      logger.error('Error saving technical report:', error)
      const errorMessage =
        getApiErrorReason(error) || 'Error al guardar el reporte técnico'
      showToast(errorMessage, 'error')
      throw error
    }
  }

  const handleGenerateTechnicalReport = () => {
    if (!selectedTicket?.id) return

    generateTechnicalReportMutation.mutate(selectedTicket.id, {
      onSuccess: () => {
        showToast('Reporte técnico generado exitosamente', 'success')
      },
      onError: (error: unknown) => {
        logger.error('Error generating technical report:', error)
        showToast('Error al generar reporte técnico', 'error')
      }
    })
  }

  const handleDeleteClick = (ticket: MaintenanceTicket) => {
    setTicketToDelete(ticket)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!ticketToDelete) return

    try {
      await deleteTicketMutation.mutateAsync(ticketToDelete.id)
      setDeleteDialogOpen(false)
      setTicketToDelete(null)
      refetchTickets()
      refetchStats()
      showToast('Ticket eliminado exitosamente', 'success')
    } catch (error: unknown) {
      logger.error('Error deleting ticket:', error)
      const errorMessage =
        getApiErrorReason(error) || 'Error al eliminar el ticket'
      showToast(errorMessage, 'error')
    }
  }

  // Los indicadores filtran la lista al hacer clic
  const applyStatFilter = (status: MaintenanceStatus[]) => {
    setFilters({ status })
    setPage(1)
  }
  const activeStat = useMemo(() => {
    const status = filters.status
    if (!status || filters.search || filters.hasPending) return null
    if (status.length === Object.values(MaintenanceStatus).length) return 'all'
    if (status.length === 1 && status[0] === MaintenanceStatus.PENDING) {
      return 'pending'
    }
    if (status.length === 1 && status[0] === MaintenanceStatus.COMPLETED) {
      return 'completed'
    }
    return null
  }, [filters])

  const handleRefresh = () => {
    refetchStats()
    refetchTickets()
  }

  return (
    <Container maxWidth='xl' sx={{ py: 3 }}>
      <LmsPageHeader
        title='Panel de Mantenimiento'
        subtitle='Gestión integral de tickets y técnicos'
        icon={<Dashboard />}
        actions={
          <Box display='flex' gap={1} flexWrap='wrap' alignItems='center'>
            <Tooltip title='Actualizar datos'>
              <IconButton
                onClick={handleRefresh}
                aria-label='Actualizar datos del panel'
              >
                <Refresh />
              </IconButton>
            </Tooltip>
            <Tooltip title='Atajos de teclado (Shift + ?)'>
              <IconButton
                onClick={() => setShortcutsHelpOpen(true)}
                aria-label='Mostrar atajos de teclado'
              >
                <Help />
              </IconButton>
            </Tooltip>
            <Button
              variant='outlined'
              startIcon={!isMobile && <FilterList />}
              onClick={() => setShowFilters(!showFilters)}
              aria-label={showFilters ? 'Ocultar filtros' : 'Mostrar filtros'}
              aria-expanded={showFilters}
              aria-controls='maintenance-filters-section'
              sx={{
                color: brand.hover,
                borderColor: brand.main,
                '&:hover': { borderColor: brand.hover, bgcolor: brand.soft }
              }}
            >
              {isMobile ? <FilterList /> : 'Filtros'}
            </Button>
            {canViewAnalytics && (
              <Button
                variant='outlined'
                startIcon={!isMobile && <Assessment />}
                onClick={() => navigate('/maintenance/analytics')}
                sx={{
                  color: brand.hover,
                  borderColor: brand.main,
                  '&:hover': { borderColor: brand.hover, bgcolor: brand.soft }
                }}
              >
                {isMobile ? <Assessment /> : 'Analíticas'}
              </Button>
            )}
            {canCreateTickets && (
              <Button
                variant='contained'
                startIcon={!isMobile && <Add />}
                onClick={() => setNewRequestOpen(true)}
                aria-label='Nueva solicitud'
                sx={{
                  bgcolor: brand.main,
                  whiteSpace: 'nowrap',
                  '&:hover': { bgcolor: brand.hover }
                }}
              >
                {isMobile ? <Add /> : 'Nueva Solicitud'}
              </Button>
            )}
          </Box>
        }
      />

      {/* Stats Cards */}
      <Grid
        container
        spacing={{ xs: 1.5, md: 3 }}
        mb={{ xs: 2, md: 3 }}
        role='region'
        aria-label='Estadísticas del panel'
        sx={{
          flexWrap: { xs: 'nowrap', md: 'wrap' },
          overflowX: { xs: 'auto', md: 'visible' },
          pb: { xs: 0.5, md: 0 }
        }}
      >
        {statsLoading ? (
          <>
            <Grid item xs={12}>
              <StatCardSkeleton />
            </Grid>
          </>
        ) : (
          <>
            <Grid item xs='auto' md={3} sx={{ minWidth: { xs: 168, md: 0 } }}>
              <LmsStatCard
                label='Total Tickets'
                value={stats?.metrics?.totalTickets || 0}
                icon={<Assignment />}
                tone='teal'
                active={activeStat === 'all'}
                onClick={() =>
                  applyStatFilter(Object.values(MaintenanceStatus))
                }
              />
            </Grid>
            <Grid item xs='auto' md={3} sx={{ minWidth: { xs: 168, md: 0 } }}>
              <LmsStatCard
                label='Pendientes'
                value={stats?.metrics?.pendingTickets || 0}
                icon={<Build />}
                tone='orange'
                active={activeStat === 'pending'}
                onClick={() => applyStatFilter([MaintenanceStatus.PENDING])}
              />
            </Grid>
            <Grid item xs='auto' md={3} sx={{ minWidth: { xs: 168, md: 0 } }}>
              <LmsStatCard
                label='Completados'
                value={stats?.metrics?.completedTickets || 0}
                icon={<CheckCircle />}
                tone='green'
                active={activeStat === 'completed'}
                onClick={() => applyStatFilter([MaintenanceStatus.COMPLETED])}
              />
            </Grid>
            <Grid item xs='auto' md={3} sx={{ minWidth: { xs: 168, md: 0 } }}>
              <LmsStatCard
                label='Tiempo Promedio'
                value={avgResolutionTimeDisplay}
                caption='Promedio de cierre'
                icon={<TrendingUp />}
                tone='blue'
              />
            </Grid>
          </>
        )}
      </Grid>

      <MaintenanceIndicatorsStrip />

      {isMobile && (
        <TextField
          fullWidth
          size='small'
          type='search'
          value={mobileSearch}
          onChange={(e) => setMobileSearch(e.target.value)}
          placeholder='Buscar tickets'
          inputProps={{ 'aria-label': 'Buscar tickets' }}
          InputProps={{
            startAdornment: (
              <InputAdornment position='start'>
                <Search fontSize='small' />
              </InputAdornment>
            )
          }}
          sx={{ mb: 2 }}
        />
      )}

      {/* Filters */}
      {showFilters && (
        <Box
          mb={3}
          id='maintenance-filters-section'
          role='region'
          aria-label='Sección de filtros'
        >
          <MaintenanceFiltersComponent
            filters={filters}
            searchOverridesStatus={searchOverridesStatus}
            onFiltersChange={(newFilters) => setFilters({ ...newFilters })}
            technicians={technicians || []}
            equipmentTypes={equipmentTypes}
            loading={ticketsLoading}
            resultsCount={ticketsData?.pagination.totalItems}
          />
        </Box>
      )}

      {/* Tickets Grid */}
      <Paper
        sx={{
          p: { xs: 2, sm: 3 },
          ...surfaceSx
        }}
      >
        <Box
          display='flex'
          flexDirection={{ xs: 'column', sm: 'row' }}
          justifyContent='space-between'
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          mb={{ xs: 2, sm: 3 }}
          gap={{ xs: 1, sm: 0 }}
        >
          <Box>
            <Typography
              variant='h6'
              sx={{
                fontSize: { xs: '1.125rem', sm: '1.25rem' },
                fontWeight: 600,
                color: neutral.text,
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1
              }}
            >
              Tickets de Mantenimiento
              {(ticketsData?.pagination.totalItems ?? 0) > 0 && (
                <Chip
                  label={`${ticketsData?.pagination.totalItems} total`}
                  size='small'
                  sx={{
                    backgroundColor: brand.soft,
                    color: brand.ink,
                    fontWeight: 600
                  }}
                />
              )}
            </Typography>
            <Typography
              variant='body2'
              sx={{ mt: 0.5, color: neutral.textMuted }}
            >
              {useCards
                ? 'Ordenados por prioridad y antigüedad.'
                : 'Ordenados por prioridad y antigüedad. Doble clic en una fila para abrir el ticket.'}
            </Typography>
          </Box>
        </Box>

        {useCards ? (
          ticketsLoading ? (
            <Grid
              container
              spacing={{ xs: 2, sm: 2, md: 3 }}
              role='status'
              aria-live='polite'
            >
              {[...Array(3)].map((_, index) => (
                <Grid item xs={12} key={index}>
                  <TicketCardSkeleton />
                </Grid>
              ))}
            </Grid>
          ) : !sortedTickets.length ? (
            <Alert severity='info' role='status'>
              No se encontraron tickets con los filtros aplicados.
            </Alert>
          ) : (
            <>
              <Grid container spacing={1.5}>
                {sortedTickets.map((ticket) => (
                  <Grid item xs={12} sm={6} key={ticket.id}>
                    <MaintenanceTicketMobileCard
                      ticket={ticket}
                      onView={handleViewTicket}
                      onEdit={handleEditTicket}
                      onDelete={
                        canDeleteTicket(ticket) ? handleDeleteClick : undefined
                      }
                    />
                  </Grid>
                ))}
              </Grid>
              {ticketsData && ticketsData.pagination.totalPages > 1 && (
                <Box display='flex' justifyContent='center' mt={2}>
                  <Pagination
                    count={ticketsData.pagination.totalPages}
                    page={page}
                    onChange={(_, newPage) => setPage(newPage)}
                    color='primary'
                    aria-label='Paginación de tickets'
                    size='small'
                    siblingCount={0}
                    boundaryCount={1}
                  />
                </Box>
              )}
            </>
          )
        ) : (
          <MaintenanceTicketsTable
            tickets={sortedTickets}
            loading={ticketsLoading}
            page={page}
            pageSize={limit}
            totalItems={ticketsData?.pagination.totalItems ?? 0}
            onPageChange={setPage}
            onView={handleViewTicket}
            onEdit={handleEditTicket}
            canDelete={canDeleteTicket}
            onDelete={handleDeleteClick}
          />
        )}
      </Paper>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        title='¿Eliminar ticket de mantenimiento?'
        message={
          <>
            Vas a eliminar el ticket{' '}
            <strong>{ticketToDelete?.ticketCode}</strong>. Esta acción no se
            puede deshacer: se eliminan también sus comentarios y archivos.
          </>
        }
        confirmLabel='Eliminar'
        tone='danger'
        loading={deleteTicketMutation.isLoading}
        onConfirm={confirmDelete}
        onClose={() => setDeleteDialogOpen(false)}
      />

      {/* Edit Ticket Dialog */}
      <FormDialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        title='Editar ticket'
        subtitle={selectedTicket?.ticketCode}
        submitLabel='Guardar'
        onSubmit={handleSaveEdit}
        loading={updateTicketMutation.isLoading}
        maxWidth='sm'
        extraActions={
          selectedTicket?.status === MaintenanceStatus.COMPLETED ? (
            <Button
              onClick={() => handleOpenTechnicalReport(selectedTicket)}
              variant='outlined'
              startIcon={<Science />}
            >
              {technicalReport?.updatedAt
                ? `Reporte técnico ${technicalReportCompletion}%`
                : 'Reporte técnico'}
            </Button>
          ) : undefined
        }
      >
        <Box sx={{ overflowY: 'auto' }}>
          <Grid container spacing={{ xs: 1, sm: 2 }} sx={{ mt: 0.5 }}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size={isMobile ? 'small' : 'medium'}>
                <Typography
                  variant='caption'
                  sx={{
                    mb: 0.75,
                    px: 0.5,
                    fontWeight: 600,
                    color: neutral.textMuted,
                    letterSpacing: '0.02em'
                  }}
                >
                  Estado
                </Typography>
                <Select
                  id='edit-status-select'
                  value={editData.status || ''}
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      status: e.target.value as MaintenanceStatus
                    }))
                  }
                  aria-label='Seleccionar estado del ticket'
                  disabled={
                    selectedTicket?.status === MaintenanceStatus.COMPLETED
                  }
                >
                  {allowedStatuses.map((status) => (
                    <MenuItem key={status} value={status}>
                      <MaintenanceStatusBadge status={status} size='small' />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {!isTechnician && (
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth size={isMobile ? 'small' : 'medium'}>
                  <Typography
                    variant='caption'
                    sx={{
                      mb: 0.75,
                      px: 0.5,
                      fontWeight: 600,
                      color: neutral.textMuted,
                      letterSpacing: '0.02em'
                    }}
                  >
                    Prioridad
                  </Typography>
                  <Select
                    id='edit-priority-select'
                    value={editData.priority || ''}
                    onChange={(e) =>
                      setEditData((prev) => ({
                        ...prev,
                        priority: e.target.value as MaintenancePriority
                      }))
                    }
                    aria-label='Seleccionar prioridad del ticket'
                    disabled={
                      selectedTicket?.status === MaintenanceStatus.COMPLETED
                    }
                  >
                    {Object.values(MaintenancePriority).map((priority) => (
                      <MenuItem key={priority} value={priority}>
                        <MaintenancePriorityBadge
                          priority={priority}
                          size='small'
                        />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}

            {!isTechnician && (
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size={isMobile ? 'small' : 'medium'}
                  label='Tipo de equipo'
                  value={editData.equipmentType || ''}
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      equipmentType: e.target.value
                    }))
                  }
                />
              </Grid>
            )}

            {!isTechnician && (
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size={isMobile ? 'small' : 'medium'}
                  label='Marca'
                  value={editData.equipmentBrand || ''}
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      equipmentBrand: e.target.value
                    }))
                  }
                />
              </Grid>
            )}

            {!isTechnician && (
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size={isMobile ? 'small' : 'medium'}
                  label='Modelo'
                  value={editData.equipmentModel || ''}
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      equipmentModel: e.target.value
                    }))
                  }
                />
              </Grid>
            )}

            {!isTechnician && (
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size={isMobile ? 'small' : 'medium'}
                  label='Número de serie'
                  value={editData.equipmentSerial || ''}
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      equipmentSerial: e.target.value
                    }))
                  }
                />
              </Grid>
            )}

            {!isTechnician && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size={isMobile ? 'small' : 'medium'}
                  label='Ubicación del equipo'
                  value={editData.location || ''}
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      location: e.target.value
                    }))
                  }
                />
              </Grid>
            )}

            {!isTechnician && (
              <Grid item xs={12}>
                <FormControl fullWidth size={isMobile ? 'small' : 'medium'}>
                  <InputLabel id='edit-technician-label'>
                    Técnico Asignado
                  </InputLabel>
                  <Select
                    labelId='edit-technician-label'
                    id='edit-technician-select'
                    value={editData.assignedTechnician || ''}
                    onChange={(e) =>
                      setEditData((prev) => ({
                        ...prev,
                        assignedTechnician: e.target.value,
                        status:
                          prev.status === MaintenanceStatus.PENDING &&
                          Boolean(e.target.value)
                            ? MaintenanceStatus.ASSIGNED
                            : prev.status
                      }))
                    }
                    label='Técnico Asignado'
                    aria-label='Seleccionar técnico asignado'
                    disabled={
                      selectedTicket?.status === MaintenanceStatus.COMPLETED
                    }
                  >
                    <MenuItem value=''>Sin asignar</MenuItem>
                    {technicians
                      ?.filter((t) => t.status === 'active')
                      .sort((a, b) => {
                        const aCapacity = a.maxWorkload - a.workload
                        const bCapacity = b.maxWorkload - b.workload
                        return bCapacity - aCapacity
                      })
                      .map((technician) => {
                        const utilizationPct =
                          (technician.workload / technician.maxWorkload) * 100
                        const isFull =
                          technician.workload >= technician.maxWorkload
                        const isNearFull = utilizationPct >= 80

                        return (
                          <MenuItem
                            key={technician.id}
                            value={technician.id}
                            disabled={isFull}
                          >
                            <Box
                              display='flex'
                              flexDirection='column'
                              width='100%'
                            >
                              <Box
                                display='flex'
                                alignItems='center'
                                gap={1}
                                width='100%'
                              >
                                <Avatar
                                  sx={{
                                    width: 32,
                                    height: 32,
                                    fontSize: '0.875rem',
                                    bgcolor: isFull
                                      ? 'error.main'
                                      : isNearFull
                                        ? 'warning.main'
                                        : 'primary.main'
                                  }}
                                >
                                  {technician.name
                                    .split(' ')
                                    .map((n) => n[0])
                                    .join('')
                                    .toUpperCase()}
                                </Avatar>

                                <Box flex={1}>
                                  <Typography
                                    variant='body2'
                                    fontWeight='medium'
                                  >
                                    {technician.name}
                                  </Typography>
                                  <Typography
                                    variant='caption'
                                    color='text.secondary'
                                  >
                                    {technician.specialization || 'General'}
                                  </Typography>
                                </Box>

                                <Box
                                  display='flex'
                                  gap={0.5}
                                  alignItems='center'
                                >
                                  <Chip
                                    size='small'
                                    label={`${technician.workload}/${technician.maxWorkload}`}
                                    color={
                                      isFull
                                        ? 'error'
                                        : isNearFull
                                          ? 'warning'
                                          : 'primary'
                                    }
                                    variant='outlined'
                                  />
                                  {isFull && (
                                    <Chip
                                      size='small'
                                      label='Completo'
                                      color='error'
                                    />
                                  )}
                                </Box>
                              </Box>

                              <Box width='100%' mt={1}>
                                <LinearProgress
                                  variant='determinate'
                                  value={utilizationPct}
                                  color={
                                    isFull
                                      ? 'error'
                                      : isNearFull
                                        ? 'warning'
                                        : 'primary'
                                  }
                                  sx={{ height: 4, borderRadius: 2 }}
                                />
                              </Box>
                            </Box>
                          </MenuItem>
                        )
                      })}
                  </Select>
                </FormControl>
              </Grid>
            )}

            {!isTechnician && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size={isMobile ? 'small' : 'medium'}
                  id='edit-scheduled-date'
                  label='Fecha Programada'
                  type='datetime-local'
                  value={
                    editData.scheduledDate
                      ? new Date(editData.scheduledDate)
                          .toISOString()
                          .slice(0, 16)
                      : ''
                  }
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      scheduledDate: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : undefined
                    }))
                  }
                  InputLabelProps={{ shrink: true }}
                  aria-label='Seleccionar fecha y hora programada'
                  inputProps={{
                    'aria-describedby': 'scheduled-date-helper'
                  }}
                />
              </Grid>
            )}

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size={isMobile ? 'small' : 'medium'}
                id='edit-intake-physical-condition'
                label='Condición inicial del equipo'
                value={editData.intakePhysicalCondition || ''}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    intakePhysicalCondition: e.target.value
                  }))
                }
                multiline
                minRows={3}
                placeholder='Rayones, golpes, faltantes o condición general al iniciar la intervención'
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size={isMobile ? 'small' : 'medium'}
                id='edit-received-accessories'
                label='Accesorios disponibles'
                value={editData.receivedAccessories || ''}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    receivedAccessories: e.target.value
                  }))
                }
                multiline
                minRows={3}
                placeholder='Cables, sensores, fuente, batería, adaptadores u otros accesorios disponibles durante el servicio'
              />
            </Grid>

            {/* Capacity Warning Alert */}
            {editData.assignedTechnician &&
              (() => {
                const selectedTech = technicians?.find(
                  (t) => t.id === editData.assignedTechnician
                )
                if (!selectedTech) return null

                const utilizationPct =
                  (selectedTech.workload / selectedTech.maxWorkload) * 100

                if (utilizationPct >= 80 && utilizationPct < 100) {
                  return (
                    <Grid item xs={12}>
                      <Alert severity='warning' sx={{ mt: 2 }}>
                        <AlertTitle>
                          Técnico casi en capacidad máxima
                        </AlertTitle>
                        <Typography variant='body2'>
                          <strong>{selectedTech.name}</strong> tiene{' '}
                          <strong>{selectedTech.workload}</strong> de{' '}
                          <strong>{selectedTech.maxWorkload}</strong> tickets
                          asignados ({utilizationPct.toFixed(0)}% utilización).{' '}
                          Considere asignar a un técnico con menos carga de
                          trabajo.
                        </Typography>
                      </Alert>
                    </Grid>
                  )
                }

                if (utilizationPct >= 100) {
                  return (
                    <Grid item xs={12}>
                      <Alert severity='error' sx={{ mt: 2 }}>
                        <AlertTitle>Técnico en capacidad máxima</AlertTitle>
                        <Typography variant='body2'>
                          <strong>{selectedTech.name}</strong> ha alcanzado su
                          capacidad máxima ({selectedTech.workload}/
                          {selectedTech.maxWorkload} tickets). Por favor
                          seleccione otro técnico disponible.
                        </Typography>
                      </Alert>
                    </Grid>
                  )
                }

                return null
              })()}
          </Grid>
        </Box>
      </FormDialog>

      <MaintenanceTechnicalReportDialog
        open={technicalReportDialogOpen}
        onClose={() => setTechnicalReportDialogOpen(false)}
        report={technicalReport}
        equipmentType={selectedTicket?.equipmentType}
        loading={technicalReportLoading}
        saving={upsertTechnicalReportMutation.isLoading}
        generatingPdf={generateTechnicalReportMutation.isLoading}
        onSave={handleSaveTechnicalReport}
        onGeneratePdf={handleGenerateTechnicalReport}
      />

      {/* Completion Costs Dialog */}
      <CompletionCostsDialog
        open={costsDialogOpen}
        onClose={() => setCostsDialogOpen(false)}
        onComplete={handleCompleteWithCosts}
        technicianName={selectedTicket?.assignedTechnician?.name}
        storedTechnicianSignature={
          selectedTicket?.technicianSignatureData ||
          (isTechnician
            ? currentTechnician?.signatureData ||
              selectedTicket?.assignedTechnician?.signatureData ||
              null
            : selectedTicket?.assignedTechnician?.signatureData || null)
        }
        canCaptureTechnicianSignature={
          !(
            selectedTicket?.technicianSignatureData ||
            currentTechnician?.signatureData ||
            selectedTicket?.assignedTechnician?.signatureData
          )
        }
        signaturesEnabled={maintenanceSignaturesEnabled}
        defaultCustomerName={selectedTicket?.customerName}
        loading={
          updateTicketMutation.isLoading ||
          uploadFilesMutation.isLoading ||
          updateTechnicianMutation.isLoading
        }
      />

      <NewMaintenanceRequestDialog
        open={newRequestOpen}
        onClose={() => setNewRequestOpen(false)}
        onCreated={(ticketId) => navigate(`/maintenance/tickets/${ticketId}`)}
      />

      {/* Keyboard Shortcuts Help Modal */}
      <KeyboardShortcutsHelp
        open={shortcutsHelpOpen}
        onClose={() => setShortcutsHelpOpen(false)}
      />
    </Container>
  )
}

export default MaintenanceDashboard
