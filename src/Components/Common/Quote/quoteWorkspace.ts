// Tipos y estilos comunes de los editores de cotización por pasos
import { brand, neutral } from 'src/theme/designTokens'

/** Algo que falta para guardar o enviar, y en qué paso se corrige */
export interface QuoteRequirement {
  key: string
  label: string
  section: number
  /** Se exige ya para guardar el borrador (si no, solo al enviar) */
  forDraft: boolean
}

export interface QuoteSummary {
  subtotal: number
  taxTotal: number
  discountTotal: number
  grandTotal: number
  validItemsCount: number
  pendingRequirements: QuoteRequirement[]
  pendingForDraft: QuoteRequirement[]
}

export const tealButtonSx = {
  borderRadius: '12px',
  textTransform: 'none',
  fontWeight: 600,
  py: 1.1,
  bgcolor: brand.main,
  '&:hover': { bgcolor: brand.hover },
  '&.Mui-disabled': { bgcolor: neutral.border, color: neutral.textFaint }
} as const

export const tealOutlineSx = {
  borderRadius: '12px',
  textTransform: 'none',
  fontWeight: 600,
  py: 1.1,
  color: brand.hover,
  borderColor: brand.main,
  '&:hover': { borderColor: brand.hover, bgcolor: brand.soft }
} as const
