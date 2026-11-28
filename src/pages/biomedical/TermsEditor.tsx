import { useState } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Chip,
  Typography
} from '@mui/material'
import { ExpandMore } from '@mui/icons-material'
import RichTextEditor from 'src/Components/Common/RichTextEditor'
import {
  BIOMEDICAL_PLACEHOLDERS,
  BIOMEDICAL_TERM_SECTIONS
} from 'src/constants/biomedical'
import type { BiomedicalTermKey, BiomedicalTerms } from 'src/types/biomedical'
import { hasTerms, htmlFromEditor, htmlToEditor } from 'src/utils/biomedical'
import { neutral } from 'src/theme/designTokens'

interface TermsEditorProps {
  terms: BiomedicalTerms
  onChange: (terms: BiomedicalTerms) => void
}

// El editor trabaja con su propio formato de listas: se convierte al abrir y al escribir
const SectionEditor = ({
  initialHtml,
  onChange
}: {
  initialHtml: string
  onChange: (html: string) => void
}) => {
  const [draft, setDraft] = useState(() => htmlToEditor(initialHtml))
  return (
    <RichTextEditor
      value={draft}
      onChange={(html) => {
        setDraft(html)
        onChange(htmlFromEditor(html))
      }}
    />
  )
}

/** Secciones de términos y condiciones, cada una con su editor visual. */
const TermsEditor = ({ terms, onChange }: TermsEditorProps) => {
  const [open, setOpen] = useState<BiomedicalTermKey | null>(null)

  return (
    <Box>
      <Typography
        component='div'
        variant='body2'
        color='text.secondary'
        sx={{ mb: 1 }}
      >
        Puedes escribir estas variables y el PDF las reemplaza:{' '}
        {BIOMEDICAL_PLACEHOLDERS.map(([token, label]) => (
          <Chip
            key={token}
            size='small'
            variant='outlined'
            label={`${token} · ${label}`}
            sx={{ m: 0.25 }}
          />
        ))}
      </Typography>
      {BIOMEDICAL_TERM_SECTIONS.map(({ key, label }) => (
        <Accordion
          key={key}
          disableGutters
          elevation={0}
          expanded={open === key}
          onChange={(_, expanded) => setOpen(expanded ? key : null)}
          // Solo el editor abierto existe: ocho Quill a la vez pesan en equipos modestos
          slotProps={{ transition: { unmountOnExit: true } }}
          sx={{ border: `1px solid ${neutral.border}`, mt: -0.125 }}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Typography fontWeight={600} sx={{ flexGrow: 1 }}>
              {label}
            </Typography>
            {!hasTerms({ [key]: terms[key] }) && (
              <Typography variant='caption' color='text.secondary'>
                Vacía: no sale en el PDF
              </Typography>
            )}
          </AccordionSummary>
          <AccordionDetails>
            <SectionEditor
              initialHtml={terms[key] ?? ''}
              onChange={(html) => onChange({ ...terms, [key]: html })}
            />
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  )
}

export default TermsEditor
