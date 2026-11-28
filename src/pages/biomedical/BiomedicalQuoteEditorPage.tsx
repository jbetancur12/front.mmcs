import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Container,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import {
  ArrowBack,
  ArrowForward,
  GroupOutlined,
  MedicalServicesOutlined,
  PersonAdd,
  ReceiptLongOutlined,
  RequestQuoteOutlined,
  Restore,
  UploadFileOutlined
} from '@mui/icons-material'
import LmsPageHeader from 'src/Components/lms/admin/LmsPageHeader'
import QuoteStepTabs from 'src/Components/Common/Quote/QuoteStepTabs'
import QuoteSummaryCard from 'src/Components/Common/Quote/QuoteSummaryCard'
import QuoteActionBar from 'src/Components/Common/Quote/QuoteActionBar'
import useActionBarBox from 'src/Components/Common/Quote/useActionBarBox'
import {
  tealOutlineSx,
  QuoteSummary
} from 'src/Components/Common/Quote/quoteWorkspace'
import FormSection from 'src/Components/Common/FormSection'
import FormDateField from 'src/Components/Common/FormDateField'
import SignalLoader from 'src/Components/Common/SignalLoader'
import EquipmentSalesCustomerDialog from '../equipment-sales/EquipmentSalesCustomerDialog'
import {
  useCreateEquipmentSalesCustomer,
  useEquipmentSalesCustomers
} from 'src/hooks/useEquipmentSales'
import {
  useBiomedicalOptions,
  useBiomedicalQuote,
  useSaveBiomedicalQuote
} from 'src/hooks/useBiomedical'
import { PERMISSIONS } from 'src/constants/permissions'
import {
  formatMoney,
  missingIssuerData,
  previewTotals
} from 'src/utils/biomedical'
import { useCan } from 'src/utils/functions'
import { notify } from 'src/utils/notify'
import { confirmDialog } from 'src/utils/confirm'
import { getApiErrorMessage } from 'src/utils/apiError'
import type { BiomedicalCustomerSnapshot } from 'src/types/biomedical'
import type { EquipmentCustomerOption } from 'src/types/equipmentSales'
import QuoteItemsEditor from './QuoteItemsEditor'
import TermsEditor from './TermsEditor'
import {
  EMPTY_CUSTOMER,
  QUOTE_STEPS,
  QuoteForm,
  emptyForm,
  formFromQuote,
  fromTemplate,
  quoteRequirements,
  toPayload
} from './quoteForm'
import { brand, neutral } from 'src/theme/designTokens'

const FULL_ROW = { gridColumn: '1 / -1' }

const STEPS = [
  {
    key: 'customer',
    label: 'Cliente',
    icon: <GroupOutlined sx={{ fontSize: 18 }} />
  },
  {
    key: 'items',
    label: 'Ítems cotizados',
    icon: <RequestQuoteOutlined sx={{ fontSize: 18 }} />
  },
  {
    key: 'conditions',
    label: 'Condiciones',
    icon: <ReceiptLongOutlined sx={{ fontSize: 18 }} />
  },
  {
    key: 'terms',
    label: 'Términos',
    icon: <UploadFileOutlined sx={{ fontSize: 18 }} />
  }
]
// Pasos con obligatorios
const TRACKED_STEPS = [QUOTE_STEPS.customer, QUOTE_STEPS.items]

const CUSTOMER_INPUTS: Array<[keyof BiomedicalCustomerSnapshot, string]> = [
  ['name', 'Nombre como sale en la oferta'],
  ['identification', 'NIT o documento'],
  ['address', 'Dirección'],
  ['city', 'Ciudad'],
  ['department', 'Departamento'],
  ['phone', 'Teléfono o celular'],
  ['email', 'Correo']
]

const snapshotOf = (
  customer: EquipmentCustomerOption
): BiomedicalCustomerSnapshot => ({
  name: customer.nombre ?? '',
  identification: customer.identificacion ?? '',
  address: customer.direccion ?? '',
  city: customer.ciudad ?? '',
  department: customer.departamento ?? '',
  phone: customer.telefono ?? '',
  email: customer.email ?? ''
})

const BiomedicalQuoteEditorPage = () => {
  const { quoteId } = useParams<{ quoteId: string }>()
  const navigate = useNavigate()
  const canCreateCustomer = useCan(PERMISSIONS.CUSTOMERS_CUSTOMER_CREATE)
  const canWorkflow = useCan(PERMISSIONS.BIOMEDICAL_QUOTE_WORKFLOW)

  const options = useBiomedicalOptions()
  const quote = useBiomedicalQuote(quoteId)
  const { data: customers = [] } = useEquipmentSalesCustomers(true)

  const [form, setForm] = useState<QuoteForm | null>(null)
  // Cambia al aplicar una plantilla, para que los editores se vuelvan a abrir con su texto
  const [termsVersion, setTermsVersion] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [step, setStep] = useState(0)
  const { containerRef, actionBarBox } = useActionBarBox(!form, true)

  const save = useSaveBiomedicalQuote(quoteId, (saved) =>
    navigate(`/biomedical/quotes/${saved.id}`)
  )
  const createCustomer = useCreateEquipmentSalesCustomer((customer) => {
    pickCustomer(customer)
    setDialogOpen(false)
  })

  useEffect(() => {
    if (form || !options.data) return
    if (quoteId) {
      if (quote.data) setForm(formFromQuote(quote.data))
      return
    }
    const { issuers, templates } = options.data
    const issuer = issuers.find((item) => item.isDefault) ?? issuers[0]
    if (!issuer) return
    setForm(
      emptyForm(
        issuer.id,
        templates.find((t) => t.issuerId === issuer.id && t.isDefault)
      )
    )
  }, [form, options.data, quote.data, quoteId])

  const totals = useMemo(
    () =>
      previewTotals(
        form?.items ?? [],
        form?.discountType ?? null,
        form?.discountValue ?? 0
      ),
    [form?.items, form?.discountType, form?.discountValue]
  )

  const loadError = options.error || quote.error
  if (loadError) {
    return (
      <Container maxWidth='xl' sx={{ py: 3 }}>
        <Alert severity='error'>
          {getApiErrorMessage(loadError, 'No se pudo cargar la cotización.')}
        </Alert>
      </Container>
    )
  }
  if (quoteId && quote.data && quote.data.status !== 'draft') {
    return <Navigate to={`/biomedical/quotes/${quoteId}`} replace />
  }
  if (!form || !options.data) return <SignalLoader message='Cargando' />

  const { issuers, templates, sequence } = options.data
  const issuer = issuers.find((item) => item.id === form.issuerId)
  const issuerTemplates = templates.filter((t) => t.issuerId === form.issuerId)
  const missing = missingIssuerData(issuer)
  const selectedCustomer =
    customers.find((customer) => customer.id === form.customerId) ?? null
  const sites: string[] = selectedCustomer
    ? selectedCustomer.sites?.length
      ? selectedCustomer.sites.map((site) => site.name)
      : selectedCustomer.sede ?? []
    : []

  const patch = (changes: Partial<QuoteForm>) =>
    setForm((current) => (current ? { ...current, ...changes } : current))

  function pickCustomer(customer: EquipmentCustomerOption | null) {
    patch({
      customerId: customer?.id ?? null,
      customerSite: '',
      customer: customer ? snapshotOf(customer) : EMPTY_CUSTOMER
    })
  }

  const pickSite = (name: string) => {
    if (!selectedCustomer) return
    const base = snapshotOf(selectedCustomer)
    const site = selectedCustomer.sites?.find((item) => item.name === name)
    patch({
      customerSite: name,
      // Los datos de la sede reemplazan a los de la empresa solo donde existan
      customer: {
        ...base,
        address: site?.address || base.address,
        city: site?.city || base.city,
        department: site?.department || base.department,
        phone: site?.contactPhone || base.phone,
        email: site?.contactEmail || base.email
      }
    })
  }

  const applyTemplate = async (
    issuerId: number,
    templateId: number | null,
    title: string
  ) => {
    const next = fromTemplate(templates.find((t) => t.id === templateId))
    const applied = fromTemplate(
      templates.find((t) => t.id === form.templateId)
    )
    const edited = (Object.keys(applied) as Array<keyof typeof applied>).some(
      (key) =>
        key !== 'templateId' &&
        JSON.stringify(form[key]) !== JSON.stringify(applied[key])
    )
    if (edited) {
      const { isConfirmed } = await confirmDialog({
        title,
        text: 'Los textos y condiciones que cambiaste se reemplazan por los de la plantilla.',
        confirmLabel: 'Reemplazar'
      })
      if (!isConfirmed) return
    }
    // Sin plantilla se quitan los textos de la otra empresa, pero se conservan las condiciones escritas
    patch(
      next.templateId
        ? { issuerId, ...next }
        : { issuerId, templateId: null, terms: {} }
    )
    setTermsVersion((version) => version + 1)
  }

  const missingData = quoteRequirements(form, totals.grandTotal)
  const summary: QuoteSummary = {
    ...totals,
    validItemsCount: form.items.filter((row) => row.description.trim()).length,
    pendingRequirements: missingData,
    pendingForDraft: missingData.filter((item) => item.forDraft)
  }

  const goToStep = (index: number) => {
    setStep(Math.min(Math.max(index, 0), STEPS.length - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = (send: boolean) => {
    const blocking = send
      ? summary.pendingRequirements
      : summary.pendingForDraft
    if (blocking.length) {
      notify.error(blocking[0].label)
      goToStep(blocking[0].section)
      return
    }
    save.mutate({ payload: toPayload(form), send })
  }

  const stepProps = (index: number) => ({
    style: { display: step === index ? undefined : 'none' }
  })

  const textField = (
    field:
      | 'validityDays'
      | 'paymentMethod'
      | 'equipmentDeliveryTime'
      | 'certificateDeliveryTime'
      | 'preparedByName'
      | 'preparedByRole',
    label: string,
    extra: Partial<React.ComponentProps<typeof TextField>> = {}
  ) => (
    <TextField
      label={label}
      value={form[field]}
      onChange={(event) => patch({ [field]: event.target.value })}
      {...extra}
    />
  )

  return (
    <Container maxWidth='xl' sx={{ py: 3 }} ref={containerRef}>
      <LmsPageHeader
        title={quoteId ? `Editar ${quote.data?.quoteCode}` : 'Nueva cotización'}
        subtitle='Oferta de mantenimiento de equipos biomédicos'
        icon={<MedicalServicesOutlined />}
        actions={
          <Button
            variant='outlined'
            startIcon={<ArrowBack />}
            onClick={() =>
              navigate(
                quoteId ? `/biomedical/quotes/${quoteId}` : '/biomedical/quotes'
              )
            }
            sx={tealOutlineSx}
          >
            Volver
          </Button>
        }
      />

      {!quoteId && !sequence.initialized && (
        <Alert
          severity='warning'
          sx={{ mb: 3 }}
          action={
            <Button onClick={() => navigate('/biomedical/settings')}>
              Configurar
            </Button>
          }
        >
          Falta configurar el consecutivo: aún no se pueden crear cotizaciones.
        </Alert>
      )}

      <QuoteStepTabs
        sections={STEPS}
        trackedSections={TRACKED_STEPS}
        activeSection={step}
        goToSection={goToStep}
        pendingBySection={STEPS.map(
          (_, index) =>
            summary.pendingRequirements.filter((r) => r.section === index)
              .length
        )}
      />

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <Box {...stepProps(QUOTE_STEPS.customer)} sx={{ minWidth: 0 }}>
            <Stack spacing={3}>
              <FormSection
                title='Encabezado'
                description='La empresa define logo, NIT, pie de página, datos de pago y textos del PDF.'
              >
                <TextField
                  select
                  label='Empresa'
                  value={form.issuerId}
                  onChange={(event) => {
                    const issuerId = Number(event.target.value)
                    const template = templates.find(
                      (t) => t.issuerId === issuerId && t.isDefault
                    )
                    applyTemplate(
                      issuerId,
                      template?.id ?? null,
                      '¿Cambiar de empresa?'
                    )
                  }}
                >
                  {issuers.map((item) => (
                    <MenuItem key={item.id} value={item.id}>
                      {item.name}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  label='Plantilla de términos'
                  value={form.templateId ?? 0}
                  disabled={!issuerTemplates.length}
                  helperText={
                    issuerTemplates.length
                      ? undefined
                      : 'Esta empresa aún no tiene plantillas'
                  }
                  onChange={(event) =>
                    applyTemplate(
                      form.issuerId,
                      Number(event.target.value) || null,
                      '¿Cambiar de plantilla?'
                    )
                  }
                >
                  <MenuItem value={0}>Sin plantilla</MenuItem>
                  {issuerTemplates.map((template) => (
                    <MenuItem key={template.id} value={template.id}>
                      {template.name}
                    </MenuItem>
                  ))}
                </TextField>
                <FormDateField
                  label='Fecha'
                  name='quoteDate'
                  value={form.quoteDate}
                  onChange={(quoteDate) => patch({ quoteDate })}
                />
                {missing.length > 0 && (
                  <Alert severity='info' sx={FULL_ROW}>
                    A {issuer?.name} le faltan datos que saldrán vacíos en el
                    PDF: {missing.join(', ')}.
                  </Alert>
                )}
              </FormSection>

              <FormSection title='Cliente'>
                <Box
                  sx={{
                    ...FULL_ROW,
                    display: 'flex',
                    gap: 2,
                    flexWrap: 'wrap'
                  }}
                >
                  <Autocomplete
                    sx={{ flex: '1 1 320px' }}
                    options={customers}
                    value={selectedCustomer}
                    onChange={(_, customer) => pickCustomer(customer)}
                    isOptionEqualToValue={(option, value) =>
                      option.id === value.id
                    }
                    getOptionLabel={(option) =>
                      [option.nombre, option.identificacion]
                        .filter(Boolean)
                        .join(' · ')
                    }
                    renderOption={(props, option) => (
                      <li {...props} key={option.id}>
                        {option.nombre} · {option.identificacion}
                      </li>
                    )}
                    renderInput={(params) => (
                      <TextField {...params} label='Cliente' />
                    )}
                  />
                  {canCreateCustomer && (
                    <Button
                      variant='outlined'
                      startIcon={<PersonAdd />}
                      onClick={() => setDialogOpen(true)}
                    >
                      Nuevo cliente
                    </Button>
                  )}
                </Box>
                {form.customerId && (
                  <>
                    {sites.length > 0 && (
                      <TextField
                        select
                        label='Sede'
                        value={form.customerSite}
                        onChange={(event) => pickSite(event.target.value)}
                        InputLabelProps={{ shrink: true }}
                        SelectProps={{ displayEmpty: true }}
                      >
                        <MenuItem value=''>Sin sede</MenuItem>
                        {[
                          ...new Set(
                            [...sites, form.customerSite].filter(Boolean)
                          )
                        ].map((name) => (
                          <MenuItem key={name} value={name}>
                            {name}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                    {CUSTOMER_INPUTS.map(([field, label]) => (
                      <TextField
                        key={field}
                        label={label}
                        value={form.customer[field] ?? ''}
                        onChange={(event) =>
                          patch({
                            customer: {
                              ...form.customer,
                              [field]: event.target.value
                            }
                          })
                        }
                      />
                    ))}
                  </>
                )}
              </FormSection>
            </Stack>
          </Box>

          <Box {...stepProps(QUOTE_STEPS.items)} sx={{ minWidth: 0 }}>
            <FormSection
              title='Servicios'
              description='Subtotal de cada línea: visitas × cantidad × precio unitario.'
            >
              <QuoteItemsEditor
                items={form.items}
                onChange={(items) => patch({ items })}
              />
              <TextField
                select
                label='Descuento'
                value={form.discountType ?? 'none'}
                onChange={(event) => {
                  const value = event.target.value
                  patch({
                    discountType:
                      value === 'percentage' || value === 'amount'
                        ? value
                        : null,
                    discountValue: ''
                  })
                }}
              >
                <MenuItem value='none'>Sin descuento</MenuItem>
                <MenuItem value='percentage'>Porcentaje</MenuItem>
                <MenuItem value='amount'>Valor en pesos</MenuItem>
              </TextField>
              {form.discountType ? (
                <TextField
                  type='number'
                  label={
                    form.discountType === 'percentage'
                      ? 'Descuento %'
                      : 'Descuento en pesos'
                  }
                  value={form.discountValue}
                  onChange={(event) =>
                    patch({ discountValue: event.target.value })
                  }
                  inputProps={{ min: 0 }}
                />
              ) : (
                <Box />
              )}
            </FormSection>
          </Box>

          <Box {...stepProps(QUOTE_STEPS.conditions)} sx={{ minWidth: 0 }}>
            <FormSection title='Condiciones'>
              {textField('validityDays', 'Validez de la oferta (días)', {
                type: 'number'
              })}
              {textField('paymentMethod', 'Forma de pago')}
              {textField('equipmentDeliveryTime', 'Entrega de equipos')}
              {textField('certificateDeliveryTime', 'Entrega de certificados')}
              {textField('preparedByName', 'Elaboró', {
                helperText: 'Si lo dejas vacío, sale tu nombre'
              })}
              {textField('preparedByRole', 'Cargo')}
              <TextField
                label='Notas internas (no salen en el PDF)'
                value={form.internalNotes}
                onChange={(event) =>
                  patch({ internalNotes: event.target.value })
                }
                multiline
                minRows={2}
                sx={FULL_ROW}
              />
            </FormSection>
          </Box>

          <Box {...stepProps(QUOTE_STEPS.terms)} sx={{ minWidth: 0 }}>
            <FormSection
              title='Términos y condiciones'
              description='Los cambios valen solo para esta cotización.'
            >
              <Box sx={FULL_ROW}>
                {form.templateId && (
                  <Button
                    startIcon={<Restore />}
                    sx={{ mb: 1, color: brand.ink }}
                    onClick={() =>
                      applyTemplate(
                        form.issuerId,
                        form.templateId,
                        '¿Restaurar desde la plantilla?'
                      )
                    }
                  >
                    Restaurar desde la plantilla
                  </Button>
                )}
                <TermsEditor
                  key={termsVersion}
                  terms={form.terms}
                  onChange={(terms) => patch({ terms })}
                />
              </Box>
            </FormSection>
          </Box>

          <Stack
            direction='row'
            justifyContent='space-between'
            alignItems='center'
            spacing={2}
            sx={{ my: 3 }}
          >
            <Button
              startIcon={<ArrowBack />}
              onClick={() => goToStep(step - 1)}
              disabled={step === 0}
              sx={{ color: neutral.textBody }}
            >
              Anterior
            </Button>
            {step < STEPS.length - 1 ? (
              <Button
                variant='outlined'
                endIcon={<ArrowForward />}
                onClick={() => goToStep(step + 1)}
                sx={tealOutlineSx}
              >
                Siguiente: {STEPS[step + 1].label}
              </Button>
            ) : (
              <Typography variant='body2' color='text.secondary'>
                Último paso: revisa el resumen y guarda la cotización.
              </Typography>
            )}
          </Stack>
        </Grid>

        <Grid item xs={12} lg={4}>
          <QuoteSummaryCard
            summary={summary}
            formatValue={formatMoney}
            completeText='Cliente e ítems están completos.'
            goToSection={goToStep}
          />
        </Grid>
      </Grid>

      <QuoteActionBar
        summary={summary}
        actionBarBox={actionBarBox}
        isSaveDisabled={save.isLoading || (!quoteId && !sequence.initialized)}
        goToSection={goToStep}
        onSaveDraft={() => submit(false)}
        onSend={canWorkflow ? () => submit(true) : undefined}
        sendLabel={['Guardar y marcar', 'como enviada']}
      />

      <EquipmentSalesCustomerDialog
        open={dialogOpen}
        mode='customer'
        isSubmitting={createCustomer.isLoading}
        onClose={() => setDialogOpen(false)}
        onSubmit={(values) => createCustomer.mutate(values)}
      />
    </Container>
  )
}

export default BiomedicalQuoteEditorPage
