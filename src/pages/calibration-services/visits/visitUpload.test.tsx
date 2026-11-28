import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CalibrationVisitCard from './CalibrationVisitCard'

const show = (status: string, uploaded: number) => {
  const onUpload = vi.fn()
  render(
    <CalibrationVisitCard
      visit={
        {
          id: 1,
          visitNumber: 1,
          status,
          startDate: '2026-11-20',
          endDate: '2026-11-20',
          metrologists: [],
          certificates: [],
          quantities: {
            planned: 3,
            executed: 3,
            uploaded,
            expectedCertificates: 3,
            delivered: 0
          }
        } as never
      }
      visits={[]}
      permissions={{ schedule: false, reschedule: false, execute: false }}
      onExecute={vi.fn()}
      onEdit={vi.fn()}
      onDueDate={vi.fn()}
      onCancel={vi.fn()}
      onUpload={onUpload}
    />
  )
  return onUpload
}

const uploadButton = () =>
  screen.queryByRole('button', { name: 'Cargar certificados' })

describe('Cargar certificados desde la visita', () => {
  it('se ofrece cuando la visita ya se registró y faltan certificados', () => {
    const onUpload = show('executed', 1)

    fireEvent.click(uploadButton() as HTMLElement)
    expect(onUpload).toHaveBeenCalled()
  })

  it('no se ofrece antes de registrar la ejecución', () => {
    show('scheduled', 0)

    expect(uploadButton()).toBeNull()
  })

  it('avisa cuando hay más certificados de los que pide la visita', () => {
    show('executed', 5)

    expect(screen.getByText(/Hay 2 certificados de más/)).toBeTruthy()
  })

  it('no se ofrece con todos cargados', () => {
    show('executed', 3)

    expect(uploadButton()).toBeNull()
  })
})
