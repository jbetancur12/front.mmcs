import type {
  BiomedicalDiscountType,
  BiomedicalIssuerData,
  BiomedicalTerms
} from 'src/types/biomedical'

const roundMoney = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100

export interface TotalsLine {
  visits: number | string
  quantity: number | string
  unitPrice: number | string
  taxRate: number | string
}

export const lineSubtotal = (line: TotalsLine) =>
  roundMoney(
    (Number(line.visits) || 0) *
      (Number(line.quantity) || 0) *
      roundMoney(Number(line.unitPrice) || 0)
  )

/**
 * Vista previa de los totales mientras se edita. Es la misma fórmula del backend
 * (services/biomedical/quoteTotals.js); lo que se guarda e imprime lo calcula él.
 */
export const previewTotals = (
  lines: TotalsLine[],
  discountType: BiomedicalDiscountType | null,
  discountValue: number | string
) => {
  const subtotals = lines.map(lineSubtotal)
  const subtotal = roundMoney(subtotals.reduce((sum, value) => sum + value, 0))
  const value = Math.max(Number(discountValue) || 0, 0)
  const rawDiscount =
    discountType === 'percentage'
      ? (subtotal * Math.min(value, 100)) / 100
      : discountType === 'amount'
        ? value
        : 0
  const discountTotal = roundMoney(Math.min(rawDiscount, subtotal))
  const factor = subtotal > 0 ? (subtotal - discountTotal) / subtotal : 0
  const taxTotal = roundMoney(
    lines.reduce(
      (sum, line, index) =>
        sum + (subtotals[index] * factor * (Number(line.taxRate) || 0)) / 100,
      0
    )
  )
  return {
    subtotal,
    discountTotal,
    taxTotal,
    grandTotal: roundMoney(subtotal - discountTotal + taxTotal)
  }
}

const money = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})

export const formatMoney = (value: number | string | null | undefined) =>
  money.format(Number(value) || 0)

/** `2026-11-28` → `28/11/2026`, sin pasar por Date (evita el corrimiento de zona). */
export const formatQuoteDate = (value: string) =>
  String(value || '')
    .slice(0, 10)
    .split('-')
    .reverse()
    .join('/')

export const hasTerms = (terms: BiomedicalTerms | undefined) =>
  Object.values(terms || {}).some((html) =>
    String(html || '')
      .replace(/<[^>]*>/g, '')
      .trim()
  )

const REQUIRED_ISSUER_DATA: Array<[keyof BiomedicalIssuerData, string]> = [
  ['nit', 'NIT'],
  ['documentCode', 'código del formato'],
  ['bankAccount', 'cuenta bancaria'],
  ['paymentEmail', 'correo para soportes de pago']
]

/** Datos de la empresa que faltan y que saldrían vacíos en el PDF. */
export const missingIssuerData = (issuer: BiomedicalIssuerData | undefined) =>
  issuer
    ? REQUIRED_ISSUER_DATA.filter(([field]) => !issuer[field]).map(
        ([, label]) => label
      )
    : []

const parseHtml = (html: string) =>
  new DOMParser().parseFromString(html || '', 'text/html').body

const moveChildren = (from: Element, to: Element) => {
  while (from.firstChild) to.appendChild(from.firstChild)
}

/**
 * Quill guarda las viñetas como `<ol><li data-list="bullet">`, y al quitar los
 * atributos quedarían numeradas en el PDF. Se guarda HTML normal (`<ul>`/`<ol>`).
 */
export const htmlFromEditor = (html: string) => {
  const body = parseHtml(html)
  body.querySelectorAll('.ql-ui').forEach((node) => node.remove())
  body.querySelectorAll('ol').forEach((list) => {
    let target: Element | null = null
    let kind = ''
    Array.from(list.children).forEach((item) => {
      const next = item.getAttribute('data-list') === 'bullet' ? 'ul' : 'ol'
      item.removeAttribute('data-list')
      if (!target || next !== kind) {
        kind = next
        target = body.ownerDocument.createElement(next)
        list.before(target)
      }
      target.appendChild(item)
    })
    list.remove()
  })
  return body.innerHTML
}

/** HTML guardado → formato de listas que entiende el editor. */
export const htmlToEditor = (html: string) => {
  const body = parseHtml(html)
  body.querySelectorAll('ul, ol').forEach((list) => {
    const kind = list.tagName === 'UL' ? 'bullet' : 'ordered'
    list.querySelectorAll(':scope > li').forEach((item) => {
      if (!item.hasAttribute('data-list')) item.setAttribute('data-list', kind)
    })
    if (list.tagName === 'UL') {
      const ordered = body.ownerDocument.createElement('ol')
      moveChildren(list, ordered)
      list.replaceWith(ordered)
    }
  })
  return body.innerHTML
}
