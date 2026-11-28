import { useState } from 'react'
import { Alert, Box, Typography } from '@mui/material'
import FormDialog from 'src/Components/Common/FormDialog'
import FileDropZone from 'src/Components/Common/FileDropZone'
import { useImportBiomedicalCatalog } from 'src/hooks/useBiomedical'
import { formatMoney } from 'src/utils/biomedical'
import { notify } from 'src/utils/notify'
import type { BiomedicalCatalogImport } from 'src/types/biomedical'
import { neutral } from 'src/theme/designTokens'

const count = (value: number, singular: string, plural: string) =>
  `${value} ${value === 1 ? singular : plural}`

const Detail = ({ title, lines }: { title: string; lines: string[] }) =>
  lines.length ? (
    <Box>
      <Typography variant='subtitle2' fontWeight={700}>
        {title}
      </Typography>
      <Box
        component='ul'
        // Con muchas filas la lista se desplaza dentro de su caja
        tabIndex={0}
        sx={{
          m: 0,
          mt: 0.5,
          py: 1,
          pr: 1,
          pl: 3,
          maxHeight: 160,
          overflowY: 'auto',
          border: `1px solid ${neutral.border}`,
          borderRadius: '8px'
        }}
      >
        {lines.map((line) => (
          <Typography component='li' variant='body2' key={line}>
            {line}
          </Typography>
        ))}
      </Box>
    </Box>
  ) : null

/** Carga del catálogo: primero revisa el archivo y solo guarda al confirmar. */
const CatalogImportDialog = ({
  open,
  onClose
}: {
  open: boolean
  onClose: () => void
}) => {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<BiomedicalCatalogImport | null>(null)
  // Para vaciar el selector: así se puede volver a elegir el mismo archivo corregido
  const [round, setRound] = useState(0)
  const upload = useImportBiomedicalCatalog()

  const close = () => {
    setFile(null)
    setPreview(null)
    setRound((value) => value + 1)
    upload.reset()
    onClose()
  }

  const choose = (selected: File) => {
    setFile(selected)
    setPreview(null)
    setRound((value) => value + 1)
    upload.mutate({ file: selected, apply: false }, { onSuccess: setPreview })
  }

  const changes = preview ? preview.create.length + preview.update.length : 0

  return (
    <FormDialog
      open={open}
      title='Cargar catálogo desde Excel'
      subtitle='Se crean los servicios nuevos y se actualizan los que ya existen. No se borra ninguno.'
      submitLabel={
        changes
          ? `Guardar ${count(changes, 'cambio', 'cambios')}`
          : 'Guardar cambios'
      }
      maxWidth='md'
      loading={upload.isLoading}
      submitDisabled={!changes || upload.isLoading}
      onClose={close}
      onSubmit={() => {
        if (!file) return
        upload.mutate({ file, apply: true }, { onSuccess: close })
      }}
    >
      <Box sx={{ display: 'grid', gap: 2 }}>
        <FileDropZone
          file={file}
          onFileSelected={choose}
          onReject={(message) => notify.error(message)}
          accept='.xlsx'
          acceptLabel='Excel (.xlsx)'
          maxSizeMb={5}
          inputKey={round}
          disabled={upload.isLoading}
        />
        {preview && (
          <>
            <Alert severity={changes ? 'info' : 'warning'}>
              {count(
                preview.create.length,
                'servicio nuevo',
                'servicios nuevos'
              )}
              , {count(preview.update.length, 'cambia', 'cambian')} y{' '}
              {count(preview.unchanged, 'queda igual', 'quedan igual')}.
              {!changes && ' No hay nada que guardar.'}
            </Alert>
            {preview.errors.length > 0 && (
              <Alert severity='error'>
                {count(
                  preview.errors.length,
                  'fila tiene un problema y no se cargará',
                  'filas tienen problemas y no se cargarán'
                )}
                . Puedes corregir el archivo y volver a elegirlo.
              </Alert>
            )}
            <Detail
              title='Filas con problemas'
              lines={preview.errors.map(
                (item) => `Fila ${item.row}: ${item.message}`
              )}
            />
            <Detail
              title='Nuevos'
              lines={preview.create.map(
                (item) => `${item.name} · ${formatMoney(item.price)}`
              )}
            />
            <Detail
              title='Cambian'
              lines={preview.update.map((item) =>
                item.price === item.previousPrice
                  ? `${item.name} · otros datos`
                  : `${item.name} · ${formatMoney(
                      item.previousPrice
                    )} → ${formatMoney(item.price)}`
              )}
            />
          </>
        )}
      </Box>
    </FormDialog>
  )
}

export default CatalogImportDialog
