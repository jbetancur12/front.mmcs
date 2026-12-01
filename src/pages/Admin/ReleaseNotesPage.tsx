import { Box, Container, Paper, Typography } from '@mui/material'
import { CampaignOutlined } from '@mui/icons-material'
import SectionHeader from 'src/Components/Common/SectionHeader'
import StatusPill, {
  type StatusPillTone
} from 'src/Components/Common/StatusPill'
import LmsPageHeader from 'src/Components/lms/admin/LmsPageHeader'
import {
  RELEASE_DATES,
  RELEASE_NOTES,
  type ReleaseNoteKind
} from 'src/constants/releaseNotes'
import { neutral } from 'src/theme/designTokens'
import { groupReleaseNotes } from './releaseNoteGroups'

const KINDS: Record<ReleaseNoteKind, { label: string; tone: StatusPillTone }> =
  {
    new: { label: 'Nuevo', tone: 'live' },
    improvement: { label: 'Mejora', tone: 'success' },
    fix: { label: 'Arreglo', tone: 'warning' }
  }

/** Novedades publicadas, explicadas para quien usa la plataforma. */
const ReleaseNotesPage = () => (
  <Container maxWidth='md' sx={{ py: 3 }}>
    <LmsPageHeader
      title='Novedades'
      subtitle='Lo que cambió en la plataforma'
      icon={<CampaignOutlined />}
    />
    {groupReleaseNotes(RELEASE_NOTES, RELEASE_DATES).map((group) => (
      <Box component='section' key={group.title} sx={{ mb: 4 }}>
        <SectionHeader title={group.title} />
        {group.notes.map((note) => (
          <Paper
            key={note.title}
            variant='outlined'
            sx={{ p: 2.5, mb: 1.5, borderRadius: 3 }}
          >
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 1,
                mb: 1
              }}
            >
              <StatusPill size='small' {...KINDS[note.kind]} />
              <Typography variant='body2' sx={{ color: neutral.textBody }}>
                {note.area}
              </Typography>
            </Box>
            <Typography variant='subtitle1' component='h3' fontWeight={700}>
              {note.title}
            </Typography>
            <Typography variant='body2' sx={{ color: neutral.textBody }}>
              {note.detail}
            </Typography>
          </Paper>
        ))}
      </Box>
    ))}
  </Container>
)

export default ReleaseNotesPage
