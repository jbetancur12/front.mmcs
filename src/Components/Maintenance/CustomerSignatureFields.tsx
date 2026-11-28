import { Grid, TextField } from '@mui/material'
import SignaturePad from './SignaturePad'
import type { CustomerSigner, CustomerSignerErrors } from './customerSignature'

interface CustomerSignatureFieldsProps {
  value: CustomerSigner
  errors: CustomerSignerErrors
  onChange: (changes: Partial<CustomerSigner>) => void
  disabled?: boolean
  padHeight?: number
}

/** Nombre, cargo y firma de quien recibe el servicio. */
const CustomerSignatureFields = ({
  value,
  errors,
  onChange,
  disabled = false,
  padHeight = 180
}: CustomerSignatureFieldsProps) => (
  <Grid container spacing={2}>
    <Grid item xs={12} sm={6}>
      <TextField
        fullWidth
        required
        label='Nombre del cliente'
        value={value.name}
        onChange={(e) => onChange({ name: e.target.value })}
        disabled={disabled}
        error={!!errors.name}
        helperText={errors.name || 'Quien recibe el servicio'}
        inputProps={{ maxLength: 255 }}
      />
    </Grid>
    <Grid item xs={12} sm={6}>
      <TextField
        fullWidth
        required
        label='Cargo del cliente'
        placeholder='Ej: Jefe de enfermería'
        value={value.position}
        onChange={(e) => onChange({ position: e.target.value })}
        disabled={disabled}
        error={!!errors.position}
        helperText={errors.position || 'Aparece en la orden de servicio'}
        inputProps={{ maxLength: 255 }}
      />
    </Grid>
    <Grid item xs={12}>
      <SignaturePad
        value={value.signature}
        onChange={(signature) => onChange({ signature })}
        disabled={disabled}
        height={padHeight}
        label='Firma del cliente'
        helperText={
          errors.signature ||
          'Pídele al cliente que firme aquí mismo con el dedo.'
        }
      />
    </Grid>
  </Grid>
)

export default CustomerSignatureFields
