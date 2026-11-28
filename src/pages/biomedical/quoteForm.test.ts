import { describe, expect, it } from 'vitest'
import { emptyForm, newItemRow, quoteRequirements } from './quoteForm'

const complete = () => ({
  ...emptyForm(1, undefined),
  customerId: 5,
  items: [newItemRow({ description: 'Balanza', unitPrice: '50000' })]
})

describe('lo que falta en una cotización de mantenimiento', () => {
  it('una nueva pide cliente e ítem antes de guardar', () => {
    const missing = quoteRequirements(emptyForm(1, undefined), 0)
    expect(missing.filter((m) => m.forDraft).map((m) => m.section)).toEqual([
      0, 1
    ])
  })

  it('completa no pide nada', () => {
    expect(quoteRequirements(complete(), 59500)).toEqual([])
  })

  it('sin valor se guarda como borrador pero no se envía', () => {
    expect(quoteRequirements({ ...complete(), items: [] }, 0)).toMatchObject([
      { key: 'total', forDraft: false }
    ])
  })
})
