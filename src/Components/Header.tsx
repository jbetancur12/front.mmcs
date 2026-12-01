import React, { useEffect, useState } from 'react'
import {
  AppBar,
  Toolbar,
  IconButton,
  Box,
  Tooltip,
  Menu,
  MenuItem,
  useTheme,
  useMediaQuery
} from '@mui/material'
import { Menu as MenuIcon } from '@mui/icons-material'
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined'
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import { useStore } from '@nanostores/react'
import { Link } from 'react-router-dom'
import { userStore } from '../store/userStore'
import { useLogout } from './Authentication/Logout'
import ActiveSessionsListDialog from './Authentication/ActiveSessionsListDialog'
import useSessionGuard from 'src/hooks/useSessionGuard'
import UserMenu from './Common/UserMenu'
import BrandLogo from './Common/BrandLogo'
import { HolidayBow } from './Common/HolidayDecorations'
import useAxiosPrivate from '@utils/use-axios-private'
import AlertsBell from './DataSheet/AlertsBell'
import { useImpersonation } from '../hooks/useImpersonation'
import ImpersonationBar from './ImpersonationBar'
import ImpersonationDialog from './ImpersonationDialog'

import { ROLE_GROUPS, getRoleLabelEs, hasAnyRole } from 'src/constants/roles'
import { PERMISSIONS } from 'src/constants/permissions'
import { useCan } from '@utils/functions'
import { openAnalyticsConsentPreferences } from 'src/utils/analyticsConsent'
import { brand, neutral, intent, withAlpha } from 'src/theme/designTokens'
import { useColorMode } from 'src/theme/ThemeModeProvider'
interface HeaderProps {
  toggleMobileMenu: () => void
}

function Header({ toggleMobileMenu }: HeaderProps): React.ReactElement {
  const theme = useTheme()
  const { mode, setMode } = useColorMode()
  const [themeMenuAnchor, setThemeMenuAnchor] = useState<null | HTMLElement>(
    null
  )
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const axiosPrivate = useAxiosPrivate()
  const $userStore = useStore(userStore)

  const logout = useLogout()
  const [apiVersion, setApiVersion] = useState<string | null>(null)

  // La versión de la API es un dato técnico: solo la ve el rol developer.
  const isDeveloper = Boolean($userStore.rol?.includes('developer'))

  useEffect(() => {
    if (!isDeveloper) {
      setApiVersion(null)
      return
    }
    axiosPrivate
      .get('/version')
      .then((response) => setApiVersion(response.data?.version ?? null))
      .catch(() => setApiVersion(null))
    // La versión de la API no cambia durante la sesión: solo se pide al
    // montar o si cambia el usuario (suplantación).
  }, [axiosPrivate, isDeveloper])
  const [impersonationDialogOpen, setImpersonationDialogOpen] = useState(false)
  const [sessionsDialogOpen, setSessionsDialogOpen] = useState(false)
  useSessionGuard()
  const {
    isImpersonating,
    impersonator,
    targetUser,
    candidates,
    searching,
    searchUsers,
    startImpersonation,
    stopImpersonation,
    clearSearch
  } = useImpersonation()

  const canImpersonate = useCan(PERMISSIONS.USERS_IMPERSONATION_USE)

  const roleLabel = getRoleLabelEs($userStore.rol?.[0])

  return (
    <>
      {isImpersonating && impersonator && targetUser && (
        <ImpersonationBar
          impersonatorName={impersonator.name}
          targetName={targetUser.name}
          targetRoles={targetUser.roles}
          onStop={stopImpersonation}
        />
      )}
      <AppBar
        position='fixed'
        elevation={0}
        sx={{
          top: 'var(--imp-h, 0px)',
          zIndex: (theme) => theme.zIndex.drawer + 1,
          backgroundColor: neutral.surface,
          color: neutral.text,
          // Escala de calibración tenue como borde inferior: marcas cada
          // 8px y una más larga cada 80px, la misma de las pantallas de acceso.
          '&::after': {
            content: '""',
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 7,
            pointerEvents: 'none',
            backgroundImage: [
              `linear-gradient(${withAlpha(brand.ink, 0.22)}, ${withAlpha(brand.ink, 0.22)})`,
              `repeating-linear-gradient(to right, ${withAlpha(brand.ink, 0.45)} 0 1px, transparent 1px 80px)`,
              `repeating-linear-gradient(to right, ${withAlpha(brand.ink, 0.25)} 0 1px, transparent 1px 8px)`
            ].join(','),
            backgroundSize: '100% 1px, 100% 7px, 100% 4px',
            backgroundPosition: 'bottom, bottom, bottom',
            backgroundRepeat: 'no-repeat'
          }
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 64 }, gap: 1 }}>
          {isMobile && (
            <IconButton
              edge='start'
              aria-label='Abrir menú'
              onClick={toggleMobileMenu}
              sx={{ mr: 0.5, color: neutral.textBody }}
            >
              <MenuIcon />
            </IconButton>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
            <Box
              component={Link}
              to='/'
              aria-label='Ir al inicio'
              sx={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                borderRadius: '8px',
                '&:focus-visible': {
                  outline: `3px solid ${brand.ink}`,
                  outlineOffset: 4
                }
              }}
            >
              <BrandLogo />
              <HolidayBow />
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {!$userStore.lmsOnly &&
              hasAnyRole($userStore.rol, ROLE_GROUPS.METROLOGY_STAFF) &&
              $userStore.email && <AlertsBell email={$userStore.email} />}

            {canImpersonate && !$userStore.lmsOnly && (
              <Tooltip title='Suplantar usuario'>
                <IconButton
                  aria-label='Suplantar usuario'
                  onClick={() => {
                    clearSearch()
                    setImpersonationDialogOpen(true)
                  }}
                  sx={{
                    color: isImpersonating
                      ? intent.warningInk
                      : neutral.textBody,
                    '&:hover': { bgcolor: neutral.surfaceHead }
                  }}
                >
                  <AdminPanelSettingsOutlinedIcon />
                </IconButton>
              </Tooltip>
            )}

            <Tooltip
              title={`Tema: ${mode === 'dark' ? 'Oscuro' : mode === 'system' ? 'Sistema' : 'Claro'}`}
            >
              <IconButton
                aria-label='Cambiar tema'
                aria-haspopup='menu'
                aria-expanded={Boolean(themeMenuAnchor)}
                onClick={(event) => setThemeMenuAnchor(event.currentTarget)}
                sx={{
                  color: neutral.textBody,
                  '&:hover': { bgcolor: neutral.surfaceHead }
                }}
              >
                {mode === 'dark' ? (
                  <DarkModeOutlinedIcon />
                ) : mode === 'system' ? (
                  <SettingsBrightnessOutlinedIcon />
                ) : (
                  <LightModeOutlinedIcon />
                )}
              </IconButton>
            </Tooltip>
            <Menu
              anchorEl={themeMenuAnchor}
              open={Boolean(themeMenuAnchor)}
              onClose={() => setThemeMenuAnchor(null)}
            >
              {(
                [
                  {
                    value: 'light',
                    label: 'Claro',
                    icon: <LightModeOutlinedIcon sx={{ fontSize: 18 }} />
                  },
                  {
                    value: 'dark',
                    label: 'Oscuro',
                    icon: <DarkModeOutlinedIcon sx={{ fontSize: 18 }} />
                  },
                  {
                    value: 'system',
                    label: 'Sistema',
                    icon: (
                      <SettingsBrightnessOutlinedIcon sx={{ fontSize: 18 }} />
                    )
                  }
                ] as const
              ).map((option) => (
                <MenuItem
                  key={option.value}
                  selected={mode === option.value}
                  onClick={() => {
                    setMode(option.value)
                    setThemeMenuAnchor(null)
                  }}
                >
                  {option.icon}
                  <Box component='span' sx={{ ml: 1 }}>
                    {option.label}
                  </Box>
                </MenuItem>
              ))}
            </Menu>

            <Box
              sx={{
                width: '1px',
                height: 28,
                bgcolor: neutral.border,
                mx: 1,
                display: { xs: 'none', md: 'block' }
              }}
            />

            <UserMenu
              name={$userStore.nombre}
              email={$userStore.email}
              roleLabel={roleLabel || undefined}
              impersonating={isImpersonating}
              onStopImpersonation={stopImpersonation}
              onLogout={logout}
              onOpenSessions={() => setSessionsDialogOpen(true)}
              onOpenAnalyticsPreferences={openAnalyticsConsentPreferences}
              versionLabel={`Versión ${import.meta.env.VITE_APP_VERSION}${
                apiVersion ? ` (API ${apiVersion})` : ''
              }`}
            />
          </Box>
        </Toolbar>
      </AppBar>
      <ActiveSessionsListDialog
        open={sessionsDialogOpen}
        onClose={() => setSessionsDialogOpen(false)}
      />
      <ImpersonationDialog
        open={impersonationDialogOpen}
        searching={searching}
        candidates={candidates}
        onSearch={searchUsers}
        onSelect={(userId) => {
          setImpersonationDialogOpen(false)
          startImpersonation(userId)
        }}
        onClose={() => {
          setImpersonationDialogOpen(false)
          clearSearch()
        }}
      />
    </>
  )
}

export default Header
