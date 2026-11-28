import { Box, Button, Paper, Stack, Typography } from '@mui/material'
import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined'
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined'
import SendOutlinedIcon from '@mui/icons-material/SendOutlined'
import { QuoteSummary, tealButtonSx, tealOutlineSx } from './quoteWorkspace'
import { brand, neutral, intent, withAlpha } from 'src/theme/designTokens'

interface QuoteActionBarProps {
  summary: QuoteSummary
  actionBarBox: { left: number; width: number } | null
  isSaveDisabled: boolean
  goToSection: (index: number) => void
  onSaveDraft: () => void
  /** Sin esta acción solo se ofrece guardar el borrador */
  onSend?: () => void
  /** Texto del botón principal; en móvil solo se ve la primera parte */
  sendLabel?: [string, string]
}

/** Barra fija inferior: estado de lo que falta y botones de guardar / enviar. */
const QuoteActionBar = ({
  summary,
  actionBarBox,
  isSaveDisabled,
  goToSection,
  onSaveDraft,
  onSend,
  sendLabel = ['Guardar y enviar', 'cotización']
}: QuoteActionBarProps) => {
  const { pendingRequirements, pendingForDraft } = summary

  return (
    <>
      <Box sx={{ height: { xs: 150, sm: 88 } }} aria-hidden />
      <Paper
        elevation={0}
        sx={{
          position: 'fixed',
          bottom: 16,
          left: actionBarBox?.left ?? 16,
          width: actionBarBox?.width ?? 'calc(100vw - 32px)',
          zIndex: 1100,
          px: { xs: 1.5, sm: 2.5 },
          py: 1.5,
          borderRadius: '16px',
          border: `1px solid ${neutral.border}`,
          boxShadow: `0 8px 24px ${withAlpha(neutral.black, 0.08)}`,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: { xs: 1, sm: 2 }
        }}
      >
        {pendingRequirements.length ? (
          <Stack direction='row' alignItems='center' spacing={1.25}>
            <ErrorOutlineOutlinedIcon
              sx={{
                color: pendingForDraft.length
                  ? intent.warning
                  : neutral.textFaint
              }}
            />
            <Typography
              variant='body2'
              sx={{
                color: neutral.textBody,
                flex: 1,
                fontSize: { xs: '0.8rem', sm: '0.875rem' }
              }}
            >
              {pendingForDraft.length
                ? `Faltan ${pendingForDraft.length} dato${pendingForDraft.length === 1 ? '' : 's'} para guardar y ${pendingRequirements.length} para enviar`
                : `Puedes guardar el borrador. Faltan ${pendingRequirements.length} dato${pendingRequirements.length === 1 ? '' : 's'} para enviar`}
            </Typography>
            <Button
              size='small'
              onClick={() => goToSection(pendingRequirements[0].section)}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                color: brand.hover
              }}
            >
              Ver qué falta
            </Button>
          </Stack>
        ) : (
          <Stack direction='row' alignItems='center' spacing={1.25}>
            <CheckCircleOutlineOutlinedIcon sx={{ color: brand.hover }} />
            <Typography variant='body2' sx={{ color: neutral.textBody }}>
              Todo listo para enviar la cotización
            </Typography>
          </Stack>
        )}
        <Stack
          direction='row'
          spacing={1}
          sx={{
            '& .MuiButton-root': {
              flex: { xs: 1, sm: 'initial' },
              whiteSpace: 'nowrap',
              px: { xs: 1, sm: 2 },
              fontSize: { xs: '0.82rem', sm: '0.875rem' }
            },
            '& .MuiButton-startIcon': { display: { xs: 'none', sm: 'inherit' } }
          }}
        >
          <Button
            variant='outlined'
            startIcon={<SaveOutlinedIcon />}
            onClick={onSaveDraft}
            disabled={isSaveDisabled}
            sx={tealOutlineSx}
          >
            Guardar borrador
          </Button>
          {onSend && (
            <Button
              variant='contained'
              disableElevation
              startIcon={<SendOutlinedIcon />}
              onClick={onSend}
              disabled={isSaveDisabled}
              sx={tealButtonSx}
            >
              {sendLabel[0]}
              <Box
                component='span'
                sx={{ display: { xs: 'none', sm: 'inline' } }}
              >
                &nbsp;{sendLabel[1]}
              </Box>
            </Button>
          )}
        </Stack>
      </Paper>
    </>
  )
}

export default QuoteActionBar
