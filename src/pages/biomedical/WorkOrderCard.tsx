import { useEffect, useState } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import {
  Close,
  DeleteOutline,
  FileDownloadOutlined,
  ImageOutlined,
  PictureAsPdfOutlined,
  UploadFileOutlined,
  VisibilityOutlined
} from '@mui/icons-material'
import FormDialog from 'src/Components/Common/FormDialog'
import FileDropZone from 'src/Components/Common/FileDropZone'
import ConfirmDialog from 'src/Components/Common/ConfirmDialog'
import SignalLoader from 'src/Components/Common/SignalLoader'
import {
  useBiomedicalDocumentFile,
  useDeleteBiomedicalDocument,
  useUploadBiomedicalDocument
} from 'src/hooks/useBiomedical'
import { PERMISSIONS } from 'src/constants/permissions'
import { useCan } from 'src/utils/functions'
import { notify } from 'src/utils/notify'
import type { BiomedicalDocument, BiomedicalQuote } from 'src/types/biomedical'
import { brand, intent, neutral } from 'src/theme/designTokens'

const MAX_MB = 15

const sizeText = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

const Preview = ({
  quoteId,
  document,
  onClose
}: {
  quoteId: number
  document: BiomedicalDocument
  onClose: () => void
}) => {
  const { data, isError } = useBiomedicalDocumentFile(quoteId, document.id)
  const [url, setUrl] = useState('')

  useEffect(() => {
    if (!data) return
    const next = URL.createObjectURL(data)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [data])

  return (
    <Dialog open onClose={onClose} maxWidth='md' fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography
          component='span'
          fontWeight={700}
          sx={{ flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere' }}
        >
          {document.fileName}
        </Typography>
        {url && (
          <Button
            component='a'
            href={url}
            download={document.fileName}
            startIcon={<FileDownloadOutlined />}
            sx={{ color: brand.ink }}
          >
            Descargar
          </Button>
        )}
        <IconButton aria-label='Cerrar' onClick={onClose}>
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        {isError ? (
          <Typography color='error'>No se pudo abrir el archivo.</Typography>
        ) : !url ? (
          <SignalLoader message='Abriendo archivo' size='small' />
        ) : document.mimeType === 'application/pdf' ? (
          <Box
            component='iframe'
            src={url}
            title={document.fileName}
            sx={{ width: '100%', height: '70vh', border: 0 }}
          />
        ) : (
          <Box
            component='img'
            src={url}
            alt={document.fileName}
            sx={{ display: 'block', maxWidth: '100%', mx: 'auto' }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Orden de trabajo de una cotización aprobada: por ahora se sube a mano (PDF o
 * foto) para tenerla junto a la oferta.
 */
const WorkOrderCard = ({ quote }: { quote: BiomedicalQuote }) => {
  const canManage =
    useCan(PERMISSIONS.BIOMEDICAL_QUOTE_DOCUMENT_UPLOAD) &&
    quote.status === 'approved'
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [notes, setNotes] = useState('')
  const [viewing, setViewing] = useState<BiomedicalDocument | null>(null)
  const [removing, setRemoving] = useState<BiomedicalDocument | null>(null)
  const upload = useUploadBiomedicalDocument(quote.id, () =>
    setUploading(false)
  )
  const remove = useDeleteBiomedicalDocument(quote.id, () => setRemoving(null))

  const openUpload = () => {
    setFile(null)
    setNotes('')
    setUploading(true)
  }

  return (
    <Paper
      component='section'
      elevation={0}
      sx={{
        p: { xs: 2, md: 3 },
        mb: 3,
        borderRadius: '16px',
        border: `1px solid ${neutral.border}`
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1
        }}
      >
        <Typography component='h2' sx={{ fontSize: 17, fontWeight: 700 }}>
          Orden de trabajo
        </Typography>
        {canManage && (
          <Button
            variant='contained'
            startIcon={<UploadFileOutlined />}
            onClick={openUpload}
            sx={{ bgcolor: brand.main, '&:hover': { bgcolor: brand.hover } }}
          >
            Subir archivo
          </Button>
        )}
      </Box>

      {!quote.documents.length && (
        <Typography variant='body2' color='text.secondary' sx={{ mt: 1 }}>
          Aún no hay una orden de trabajo adjunta. Admite PDF o imagen.
        </Typography>
      )}

      {quote.documents.map((document) => (
        <Box
          key={document.id}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            py: 1.25,
            mt: 1,
            borderTop: `1px solid ${neutral.border}`
          }}
        >
          {document.mimeType === 'application/pdf' ? (
            <PictureAsPdfOutlined sx={{ color: intent.danger }} />
          ) : (
            <ImageOutlined sx={{ color: intent.info }} />
          )}
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              variant='body2'
              fontWeight={600}
              sx={{ overflowWrap: 'anywhere' }}
            >
              {document.fileName}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              {[
                sizeText(document.size),
                new Date(document.createdAt).toLocaleString('es-CO'),
                document.uploadedByName,
                document.notes
              ]
                .filter(Boolean)
                .join(' · ')}
            </Typography>
          </Box>
          <Tooltip title='Ver'>
            <IconButton
              aria-label={`Ver ${document.fileName}`}
              sx={{ color: brand.ink }}
              onClick={() => setViewing(document)}
            >
              <VisibilityOutlined fontSize='small' />
            </IconButton>
          </Tooltip>
          {canManage && (
            <Tooltip title='Quitar'>
              <IconButton
                color='error'
                aria-label={`Quitar ${document.fileName}`}
                onClick={() => setRemoving(document)}
              >
                <DeleteOutline fontSize='small' />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      ))}

      <FormDialog
        open={uploading}
        title='Subir orden de trabajo'
        subtitle={quote.quoteCode}
        submitLabel='Subir archivo'
        loading={upload.isLoading}
        submitDisabled={!file}
        onClose={() => setUploading(false)}
        onSubmit={() => file && upload.mutate({ file, notes })}
      >
        <Box sx={{ display: 'grid', gap: 2 }}>
          {uploading && (
            <FileDropZone
              file={file}
              onFileSelected={setFile}
              onReject={(message) => notify.error(message)}
              accept='.pdf,.jpg,.jpeg,.png,.webp'
              acceptLabel='PDF o imagen'
              maxSizeMb={MAX_MB}
            />
          )}
          <TextField
            label='Nota (opcional)'
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            inputProps={{ maxLength: 500 }}
          />
        </Box>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(removing)}
        title='¿Quitar el archivo?'
        message={`${removing?.fileName ?? ''} se borrará de la cotización.`}
        confirmLabel='Quitar'
        tone='danger'
        loading={remove.isLoading}
        onConfirm={() => removing && remove.mutate(removing.id)}
        onClose={() => setRemoving(null)}
      />

      {viewing && (
        <Preview
          quoteId={quote.id}
          document={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </Paper>
  )
}

export default WorkOrderCard
