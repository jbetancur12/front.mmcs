import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ReleaseUploadDialog from '../../../Components/ReleaseCertificates/ReleaseUploadDialog'

vi.mock('src/hooks/releaseCertificates/useReleaseUploadQueue', () => ({
  useReleaseUploadQueue: () => ({ rows: [], running: false, reset: vi.fn() })
}))
vi.mock('src/hooks/releaseCertificates/useReleaseCertificates', () => ({
  useReleaseCustomerSearch: () => ({ data: [], isFetching: false })
}))
vi.mock('../../../Components/ReleaseCertificates/ReleaseServicePicker', () => ({
  default: () => <div>selector de servicio</div>
}))

const service = {
  id: 1,
  serviceCode: 'SCL-1',
  status: 'in_execution' as const,
  customerId: 3,
  customerName: 'Cliente de prueba',
  certificates: { total: 0, released: 0 }
}

describe('Cargar certificados desde una orden', () => {
  it('no pregunta la orden ni el cliente: los muestra', () => {
    render(
      <ReleaseUploadDialog open onClose={vi.fn()} initialService={service} />
    )

    expect(screen.getByText('SCL-1')).toBeTruthy()
    expect(screen.getByText('Cliente de prueba')).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByText('selector de servicio')).toBeNull()
  })

  it('desde la bandeja sigue ofreciendo elegirlos', () => {
    render(<ReleaseUploadDialog open onClose={vi.fn()} />)

    expect(screen.getByRole('combobox')).toBeTruthy()
    expect(screen.getByText('selector de servicio')).toBeTruthy()
  })
})
