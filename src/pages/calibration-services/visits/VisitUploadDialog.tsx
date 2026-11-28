import { useMemo } from 'react'
import { useQueryClient } from 'react-query'
import ReleaseUploadDialog from '../../../Components/ReleaseCertificates/ReleaseUploadDialog'
import { CALIBRATION_SERVICE_QUERY_KEYS } from '../../../hooks/useCalibrationServices'
import { CalibrationService } from '../../../types/calibrationService'
import { CalibrationVisit } from '../../../types/calibrationVisit'

interface Props {
  service: CalibrationService
  /** Visita desde la que se carga; null = cerrado. */
  visit: CalibrationVisit | null
  onClose: () => void
}

/** Carga de certificados desde una visita: la orden y la visita ya vienen elegidas. */
const VisitUploadDialog = ({ service, visit, onClose }: Props) => {
  const queryClient = useQueryClient()
  const summary = service.releaseCertificates
  const initialService = useMemo(
    () => ({
      id: service.id,
      serviceCode: service.serviceCode,
      status: service.status,
      customerId: service.customerId ?? null,
      customerName: service.customer?.nombre ?? null,
      certificates: {
        total: summary?.total ?? 0,
        released: summary?.released ?? 0
      }
    }),
    [service, summary]
  )

  // Montado solo al abrir: cada visita empieza con la lista de archivos vacía.
  if (!visit) return null

  return (
    <ReleaseUploadDialog
      open
      onClose={onClose}
      initialService={initialService}
      initialVisit={{
        id: visit.id,
        visitNumber: visit.visitNumber,
        pending: Math.max(
          visit.quantities.expectedCertificates - visit.quantities.uploaded,
          0
        )
      }}
      onUploaded={() => {
        void queryClient.invalidateQueries([CALIBRATION_SERVICE_QUERY_KEYS.all])
        void queryClient.invalidateQueries([
          CALIBRATION_SERVICE_QUERY_KEYS.detail
        ])
      }}
    />
  )
}

export default VisitUploadDialog
