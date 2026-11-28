import { Chip, Paper, Stack, Tab, Tabs } from '@mui/material'
import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import { brand, neutral, withAlpha } from 'src/theme/designTokens'

interface QuoteStepTabsProps {
  sections: ReadonlyArray<{
    key: string
    label: string
    icon: React.ReactElement
  }>
  /** Pasos con obligatorios: muestran el visto bueno cuando no les falta nada */
  trackedSections: readonly number[]
  activeSection: number
  goToSection: (index: number) => void
  pendingBySection: number[]
}

/** Navegación por pasos con el número de pendientes de cada uno. */
const QuoteStepTabs = ({
  sections,
  trackedSections,
  activeSection,
  goToSection,
  pendingBySection
}: QuoteStepTabsProps) => (
  <Paper
    elevation={0}
    sx={{
      mb: 3,
      borderRadius: '14px',
      border: `1px solid ${withAlpha(neutral.black, 0.06)}`,
      overflow: 'hidden'
    }}
  >
    <Tabs
      value={activeSection}
      onChange={(_, v) => goToSection(v)}
      variant='scrollable'
      scrollButtons={false}
      sx={{
        minHeight: 48,
        px: 1.5,
        '& .MuiTab-root': {
          minHeight: 48,
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '0.8rem',
          px: 2,
          gap: 1,
          color: 'text.secondary',
          '&.Mui-selected': { color: brand.hover }
        },
        '& .MuiTabs-indicator': {
          backgroundColor: brand.main,
          height: 3,
          borderRadius: '3px 3px 0 0'
        }
      }}
    >
      {sections.map((section, index) => (
        <Tab
          key={section.key}
          icon={section.icon}
          iconPosition='start'
          label={
            <Stack direction='row' alignItems='center' spacing={1}>
              <span>{section.label}</span>
              {pendingBySection[index] > 0 ? (
                <Chip
                  size='small'
                  color='warning'
                  variant='outlined'
                  label={pendingBySection[index]}
                  aria-label={`${pendingBySection[index]} pendientes`}
                  sx={{
                    height: 20,
                    minWidth: 22,
                    '& .MuiChip-label': {
                      fontSize: '0.7rem',
                      px: 0.8,
                      fontWeight: 700
                    }
                  }}
                />
              ) : trackedSections.includes(index) ? (
                <CheckCircleOutlineOutlinedIcon
                  aria-label='Completo'
                  sx={{ fontSize: 16, color: brand.hover }}
                />
              ) : null}
            </Stack>
          }
        />
      ))}
    </Tabs>
  </Paper>
)

export default QuoteStepTabs
