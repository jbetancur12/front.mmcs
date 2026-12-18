import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@utils/use-axios-private', () => ({
  default: () => ({ put: vi.fn() })
}))

// El selector real arma el valor tecleando por secciones; aquí basta ver lo que el modal recibe en onChange.
vi.mock('@mui/x-date-pickers', () => ({
  LocalizationProvider: ({ children }: { children: React.ReactNode }) =>
    children,
  DatePicker: ({
    label,
    value,
    onChange
  }: {
    label: string
    value: Date | null
    onChange: (date: Date | null) => void
  }) => (
    <input
      aria-label={label}
      data-value={value ? value.toISOString() : ''}
      onChange={(event) =>
        onChange(event.target.value ? new Date(event.target.value) : null)
      }
    />
  )
}))
vi.mock('@mui/x-date-pickers/AdapterDateFns', () => ({ AdapterDateFns: {} }))

import UpdateCertificateModal from './UpdateCertificateModal'

describe('UpdateCertificateModal: fechas', () => {
  const errors: string[] = []
  const onError = (event: ErrorEvent) => {
    event.preventDefault()
    errors.push(event.message)
  }

  beforeEach(() => {
    errors.length = 0
    window.addEventListener('error', onError)
  })

  afterEach(() => {
    window.removeEventListener('error', onError)
  })

  const renderModal = (currentPeriodMonths?: number) =>
    render(
      <UpdateCertificateModal
        open
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        id='1'
        currentPeriodMonths={currentPeriodMonths}
      />
    )

  it('una fecha de calibración a medias (inválida) no lanza "Invalid time value"', () => {
    renderModal()

    fireEvent.change(screen.getByLabelText('Fecha de calibración'), {
      target: { value: 'no-es-fecha' }
    })

    expect(
      errors.filter((message) => message.includes('Invalid time value'))
    ).toEqual([])
    expect(
      screen.getByLabelText('Fecha de calibración').getAttribute('data-value')
    ).toBe('')
  })

  it('sin periodo previo calcula la próxima calibración un año después', () => {
    renderModal()

    fireEvent.change(screen.getByLabelText('Fecha de calibración'), {
      target: { value: '2024-05-10T12:00:00' }
    })

    expect(screen.getByText('10 de mayo de 2025')).toBeTruthy()
  })

  it('un certificado a 6 meses conserva su periodo al actualizarlo', () => {
    renderModal(6)

    fireEvent.change(screen.getByLabelText('Fecha de calibración'), {
      target: { value: '2024-05-10T12:00:00' }
    })

    expect(screen.getByText('10 de noviembre de 2024')).toBeTruthy()
  })

  it('un periodo de otro número de meses arranca en «Otro» con ese número', () => {
    renderModal(18)

    expect(
      (screen.getByLabelText('Número de meses') as HTMLInputElement).value
    ).toBe('18')

    fireEvent.change(screen.getByLabelText('Fecha de calibración'), {
      target: { value: '2024-05-10T12:00:00' }
    })

    expect(screen.getByText('10 de noviembre de 2025')).toBeTruthy()
  })
})
