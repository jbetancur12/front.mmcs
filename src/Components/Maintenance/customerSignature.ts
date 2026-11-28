export interface CustomerSigner {
  name: string
  position: string
  signature: string | null
}

export type CustomerSignerErrors = Partial<Record<keyof CustomerSigner, string>>

/** Datos del cliente que se envían al ticket. */
export interface CustomerSignaturePayload {
  customerSignerName: string
  customerSignerPosition: string
  customerSignatureData: string
}

export const validateCustomerSigner = (
  signer: CustomerSigner
): CustomerSignerErrors => {
  const errors: CustomerSignerErrors = {}
  if (signer.name.trim().length < 2) {
    errors.name = 'Ingresa el nombre del cliente'
  }
  if (signer.position.trim().length < 2) {
    errors.position = 'Ingresa el cargo del cliente'
  }
  if (!signer.signature) {
    errors.signature = 'La firma del cliente es requerida'
  }
  return errors
}

export const toCustomerSignaturePayload = (
  signer: CustomerSigner
): CustomerSignaturePayload => ({
  customerSignerName: signer.name.trim(),
  customerSignerPosition: signer.position.trim(),
  customerSignatureData: signer.signature as string
})
