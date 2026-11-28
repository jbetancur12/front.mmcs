import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import VisitExecutionDialog from './VisitExecutionDialog'

vi.mock('../../../hooks/useCalibrationVisits', () => ({
  useServiceVisits: () => ({ data: undefined }),
  useVisitMutation: () => ({ mutate: vi.fn(), isLoading: false })
}))
vi.mock('./VisitItemsPicker', () => ({
  default: () => null,
  buildPickerItems: () => []
}))

const open = (endDate: string) =>
  render(
    <VisitExecutionDialog
      service={{ id: 1, serviceCode: 'SCL-1' } as never}
      visit={
        {
          id: 1,
          visitNumber: 1,
          status: 'scheduled',
          startDate: '2020-01-01',
          endDate,
          items: [{ itemId: 5, plannedQuantity: 2 }]
        } as never
      }
      onClose={vi.fn()}
    />
  )

const saveButton = () =>
  screen.getByRole('button', {
    name: 'Registrar ejecución'
  }) as HTMLButtonElement

describe('Registrar ejecución antes de la fecha final', () => {
  it('solo deja guardar al marcar que ya terminó', () => {
    open('2999-12-08')

    expect(saveButton().disabled).toBe(true)
    expect(screen.queryByRole('radio')).toBeNull()

    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Ya terminó (la fecha final pasa a hoy)'
      })
    )
    expect(saveButton().disabled).toBe(false)
  })

  it('desde la fecha final no pregunta', () => {
    open('2020-01-02')

    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(saveButton().disabled).toBe(false)
  })
})
