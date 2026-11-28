import { describe, expect, it } from 'vitest'
import {
  htmlFromEditor,
  htmlToEditor,
  missingIssuerData,
  previewTotals
} from './biomedical'
import type { BiomedicalIssuerData } from 'src/types/biomedical'

const line = (
  visits: number,
  quantity: number,
  unitPrice: number,
  taxRate = 19
) => ({ visits, quantity, unitPrice, taxRate })

describe('totales de la cotización de mantenimiento', () => {
  it('reproduce la oferta MAT-CIB-1770', () => {
    const lines = [
      line(1, 7, 25000),
      line(2, 1, 40000),
      line(2, 1, 60000),
      line(2, 2, 15000),
      line(2, 1, 130000),
      line(2, 1, 15000),
      line(2, 1, 30000)
    ]
    expect(previewTotals(lines, null, 0)).toEqual({
      subtotal: 785000,
      discountTotal: 0,
      taxTotal: 149150,
      grandTotal: 934150
    })
  })

  it('calcula el IVA sobre la base descontada, igual que el backend', () => {
    expect(previewTotals([line(1, 1, 100000)], 'percentage', 10)).toMatchObject(
      { discountTotal: 10000, grandTotal: 107100 }
    )
    expect(
      previewTotals(
        [line(1, 1, 100000), line(1, 1, 100000, 0)],
        'amount',
        50000
      )
    ).toMatchObject({ taxTotal: 14250, grandTotal: 164250 })
  })

  it('avisa qué datos de la empresa saldrían vacíos', () => {
    expect(
      missingIssuerData({
        nit: '900',
        documentCode: null,
        bankAccount: null,
        paymentEmail: 'a@example.com'
      } as BiomedicalIssuerData)
    ).toEqual(['código del formato', 'cuenta bancaria'])
  })
})

describe('listas del editor de términos', () => {
  it('conserva las viñetas al ir y volver del editor', () => {
    const saved = '<p>Hola</p><ul><li>Uno</li><li>Dos</li></ul>'
    expect(htmlToEditor(saved)).toBe(
      '<p>Hola</p><ol><li data-list="bullet">Uno</li><li data-list="bullet">Dos</li></ol>'
    )
    expect(htmlFromEditor(htmlToEditor(saved))).toBe(saved)
  })

  it('separa viñetas y numeradas que el editor junta en una lista', () => {
    expect(
      htmlFromEditor(
        '<ol><li data-list="bullet"><span class="ql-ui"></span>a</li><li data-list="ordered">b</li></ol>'
      )
    ).toBe('<ul><li>a</li></ul><ol><li>b</li></ol>')
  })
})
