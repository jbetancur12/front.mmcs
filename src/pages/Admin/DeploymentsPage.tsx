import { useState } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Container,
  Paper,
  Tab,
  Tabs,
  Typography
} from '@mui/material'
import { ExpandMore, Refresh, RocketLaunchOutlined } from '@mui/icons-material'
import EmptyState from 'src/Components/Common/EmptyState'
import SignalLoader from 'src/Components/Common/SignalLoader'
import StatusPill from 'src/Components/Common/StatusPill'
import LmsPageHeader from 'src/Components/lms/admin/LmsPageHeader'
import {
  type DeployApp,
  type Deployment,
  useDeployments
} from 'src/hooks/useDeployments'
import { getApiErrorReason } from 'src/utils/apiError'
import { neutral } from 'src/theme/designTokens'
import { groupCommits, releaseName, shortCommit } from './deploymentLabels'

const APP_NAMES: Record<DeployApp, string> = { api: 'API', front: 'Front' }

const formatDate = (value: string) =>
  new Date(value).toLocaleString('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short'
  })

const changesLabel = (count: number) =>
  count === 1 ? '1 cambio' : `${count} cambios`

/** Qué commit corre ahora y si coincide con lo último anotado. */
const RunningCard = ({
  app,
  commit,
  lastSuccess
}: {
  app: DeployApp
  commit: string | null
  lastSuccess?: Deployment
}) => {
  const matches = Boolean(commit && lastSuccess?.toCommit === commit)
  return (
    <Paper variant='outlined' sx={{ p: 2.5, borderRadius: 3 }}>
      <Typography variant='body2' sx={{ color: neutral.textBody }}>
        {APP_NAMES[app]} en ejecución
      </Typography>
      <Typography variant='h5' component='p' fontWeight={700} sx={{ my: 0.5 }}>
        {commit ? shortCommit(commit) : 'Sin dato'}
      </Typography>
      {matches && lastSuccess ? (
        <Typography variant='body2' sx={{ color: neutral.textBody }}>
          Desplegado el {formatDate(lastSuccess.createdAt)}
        </Typography>
      ) : null}
      {commit && !matches ? (
        <StatusPill
          size='small'
          tone={lastSuccess ? 'warning' : 'idle'}
          label={
            lastSuccess
              ? 'No es el último despliegue anotado'
              : 'Aún sin despliegues anotados'
          }
        />
      ) : null}
      {!commit ? (
        <Typography variant='body2' sx={{ color: neutral.textBody }}>
          No se conoce el commit (normal en un equipo local)
        </Typography>
      ) : null}
    </Paper>
  )
}

const Changes = ({ deployment }: { deployment: Deployment }) => {
  const hidden = deployment.commitCount - deployment.commits.length
  return (
    <>
      {deployment.migrations.length > 0 && (
        <Alert severity='info' sx={{ mb: 2, wordBreak: 'break-word' }}>
          Migraciones:{' '}
          {deployment.migrations
            .map((file) => file.replace(/^migrations\//, ''))
            .join(', ')}
        </Alert>
      )}
      {deployment.commits.length === 0 && (
        <Typography variant='body2' sx={{ color: neutral.textBody }}>
          Sin lista de cambios: fue un reinicio o no se conocía el despliegue
          anterior.
        </Typography>
      )}
      {groupCommits(deployment.commits).map((group) => (
        <Box key={group.title} sx={{ mb: 2 }}>
          <Typography variant='subtitle2' component='h3' fontWeight={700}>
            {group.title} ({group.entries.length})
          </Typography>
          <Box component='ul' sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
            {group.entries.map((entry) => (
              <Typography
                key={entry.hash}
                component='li'
                variant='body2'
                sx={{ mb: 0.5, wordBreak: 'break-word' }}
              >
                {entry.scope && <strong>{entry.scope}: </strong>}
                {entry.text}{' '}
                <Box
                  component='span'
                  sx={{ color: neutral.textMuted, fontFamily: 'monospace' }}
                >
                  {shortCommit(entry.hash)}
                </Box>
              </Typography>
            ))}
          </Box>
        </Box>
      ))}
      {hidden > 0 && (
        <Typography variant='body2' sx={{ color: neutral.textBody }}>
          Y {changesLabel(hidden)} más que no se listan.
        </Typography>
      )}
    </>
  )
}

const DeploymentRow = ({
  deployment,
  defaultExpanded
}: {
  deployment: Deployment
  defaultExpanded: boolean
}) => (
  <Accordion
    variant='outlined'
    disableGutters
    defaultExpanded={defaultExpanded}
    TransitionProps={{ unmountOnExit: true }}
  >
    <AccordionSummary expandIcon={<ExpandMore />}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
          width: '100%'
        }}
      >
        <Typography fontWeight={700} sx={{ minWidth: 48 }}>
          {APP_NAMES[deployment.app]}
        </Typography>
        <Typography>
          {deployment.version && `Versión ${deployment.version} · `}
          {releaseName(deployment.createdAt, deployment.toCommit)}
        </Typography>
        <StatusPill
          size='small'
          tone={deployment.status === 'success' ? 'success' : 'error'}
          label={
            deployment.status === 'success' ? 'Desplegado' : 'Se revirtió solo'
          }
        />
        <Typography variant='body2' sx={{ color: neutral.textBody }}>
          {formatDate(deployment.createdAt)} ·{' '}
          {changesLabel(deployment.commitCount)}
          {deployment.migrations.length > 0 && ' · con migraciones'}
        </Typography>
      </Box>
    </AccordionSummary>
    <AccordionDetails>
      <Changes deployment={deployment} />
    </AccordionDetails>
  </Accordion>
)

type Filter = 'all' | DeployApp

/** Panel de desarrollador: qué versión corre y qué entró en cada despliegue. */
const DeploymentsPage = () => {
  const { data, isLoading, isFetching, error, refetch } = useDeployments()
  const [filter, setFilter] = useState<Filter>('all')
  const items = data?.items ?? []
  const visible = items.filter(
    (item) => filter === 'all' || item.app === filter
  )
  const lastSuccess = (app: DeployApp) =>
    items.find((item) => item.app === app && item.status === 'success')

  return (
    <Container maxWidth='lg' sx={{ py: 3 }}>
      <LmsPageHeader
        title='Despliegues'
        subtitle='Qué versión está corriendo y qué cambios entraron'
        icon={<RocketLaunchOutlined />}
        actions={
          <Button
            variant='outlined'
            startIcon={<Refresh />}
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            Actualizar
          </Button>
        }
      />
      {isLoading && <SignalLoader />}
      {error ? (
        <Alert severity='error'>
          {getApiErrorReason(error) ?? 'No se pudo consultar los despliegues'}
        </Alert>
      ) : null}
      {data ? (
        <>
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              mb: 3,
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }
            }}
          >
            <RunningCard
              app='api'
              commit={data.running.apiCommit}
              lastSuccess={lastSuccess('api')}
            />
            <RunningCard
              app='front'
              commit={data.frontCommit}
              lastSuccess={lastSuccess('front')}
            />
          </Box>
          <Tabs
            value={filter}
            onChange={(_, value: Filter) => setFilter(value)}
            sx={{ mb: 2 }}
          >
            <Tab value='all' label='Todos' />
            <Tab value='api' label='API' />
            <Tab value='front' label='Front' />
          </Tabs>
          {visible.length === 0 ? (
            <EmptyState
              icon={<RocketLaunchOutlined />}
              title='Todavía no hay despliegues anotados'
              hint='El historial empieza con el próximo despliegue; no incluye los anteriores.'
            />
          ) : (
            visible.map((deployment, index) => (
              <DeploymentRow
                key={deployment.id}
                deployment={deployment}
                defaultExpanded={index === 0}
              />
            ))
          )}
        </>
      ) : null}
    </Container>
  )
}

export default DeploymentsPage
