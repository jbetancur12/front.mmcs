import { describe, expect, it } from 'vitest'
import {
  toCustomerSignaturePayload,
  validateCustomerSigner
} from './customerSignature'

const signer = {
  name: ' Ana Pérez ',
  position: ' Jefe de enfermería ',
  signature: 'data:image/png;base64,xx'
}

describe('firma del cliente', () => {
  it('exige nombre, cargo y firma', () => {
    expect(
      Object.keys(
        validateCustomerSigner({ name: '', position: ' ', signature: null })
      )
    ).toEqual(['name', 'position', 'signature'])
    expect(validateCustomerSigner(signer)).toEqual({})
  })

  it('envía los textos sin espacios sobrantes', () => {
    expect(toCustomerSignaturePayload(signer)).toEqual({
      customerSignerName: 'Ana Pérez',
      customerSignerPosition: 'Jefe de enfermería',
      customerSignatureData: signer.signature
    })
  })
})
