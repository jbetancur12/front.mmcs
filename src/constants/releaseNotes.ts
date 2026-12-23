/**
 * Novedades de la plataforma en lenguaje sencillo (Ajustes › Novedades). Lo más reciente va primero.
 * Cómo escribirlas: AGENTS.md, «Novedades para usuarios». Salen publicadas con el despliegue del front.
 *
 * Una novedad nueva se escribe con version 'pendiente' y sin fecha. Al preparar la versión
 * (scripts/update-version.js) recibe el número y la fecha queda en RELEASE_DATES.
 */
export type ReleaseNoteKind = 'new' | 'improvement' | 'fix'

export interface ReleaseNote {
  /** Versión del front en la que salió; `pendiente` si aún no se prepara, `anterior` si es previa a este esquema. */
  version: string
  /** Solo en las `anterior`: fecha `yyyy-MM-dd`. */
  date?: string
  kind: ReleaseNoteKind
  /** Módulo, como se llama en el menú. */
  area: string
  title: string
  detail: string
}

/** Fecha de cada versión, `yyyy-MM-dd`. La agrega scripts/update-version.js. */
export const RELEASE_DATES: Record<string, string> = {
  '1.14.1': '2026-12-22',
  '1.14.0': '2026-12-17',
  '1.13.2': '2026-12-15',
  '1.13.1': '2026-12-01',
  '1.13.0': '2026-11-30',
  '1.12.0': '2026-11-30'
}

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: '1.14.1',
    kind: 'fix',
    area: 'Servicios de calibración',
    title:
      'Los equipos de visitas programadas hace tiempo ya pasan a Operación',
    detail:
      'En las órdenes programadas antes de que existieran las visitas, al usar «Registrar ejecución» las cantidades quedaban en la visita pero no llegaban a la pestaña Operación, y al crear un corte aparecía que no había equipos disponibles. Ahora sí pasan. Si ya habías registrado una de esas visitas, no tienes que repetir nada: al abrir la orden en ejecución, Operación se pone al día sola y los equipos quedan disponibles para el corte.'
  },
  {
    version: '1.14.0',
    kind: 'fix',
    area: 'Calibración',
    title: 'El periodo de calibración se conserva y puede ser de otros meses',
    detail:
      'Al corregir la fecha en «Editar datos» o al subir un PDF nuevo con «Actualizar certificado», la próxima calibración quedaba siempre a un año, aunque el equipo fuera a 6 meses. Ahora se conserva el periodo que tenía el certificado. En esos dos formularios, al subir un certificado nuevo y al liberar un certificado puedes elegir 6 meses, 12 meses u «Otro» y escribir el número de meses. La fecha de la próxima calibración se calcula sola y se muestra antes de guardar.'
  },
  {
    version: '1.14.0',
    kind: 'fix',
    area: 'Servicios de calibración',
    title: 'Al duplicar una cotización se conservan los puntos y el rango',
    detail:
      'Al duplicar una cotización, los ítems con puntos de calibración quedaban con la cantidad de puntos y el rango de medición vacíos, y había que escribirlos otra vez. Ahora se copian junto con el resto del ítem.'
  },
  {
    version: '1.14.0',
    kind: 'new',
    area: 'Servicios de calibración',
    title: 'Reemplazar una cotización aprobada mientras no se ejecute',
    detail:
      'Cuando el cliente pide cambios directamente a comercial (por ejemplo, agregar equipos) y el servicio aún no ha empezado a ejecutarse, ahora puedes usar «Reemplazar cotización». Se crea una cotización nueva con todo lo de la anterior para que la modifiques, y en las observaciones aparece la leyenda «Esta oferta reconsidera en su totalidad la oferta No. …», resaltada en un recuadro en el PDF. No pasa por revisión técnica. La anterior sigue vigente hasta que el cliente aprueba la nueva; entonces se anula sola y la nueva hereda su orden de servicio y su programación (fecha, metrólogo y visitas), con un aviso si los ítems cambiaron para que revises la programación. Mientras hay un reemplazo en curso la anterior sigue vigente, pero no se puede iniciar su ejecución: el servicio muestra un aviso (también al metrólogo) y «Mis pendientes» lista los reemplazos sin resolver para que no se queden olvidados. Si el cliente rechaza la nueva, esta vence o se cancela, la anterior se desbloquea sola y el aviso lo dice. En el listado puedes filtrar «Reemplazos» para encontrar todas las cotizaciones hechas por un cambio del cliente. No se puede reemplazar si ya hay visitas ejecutadas o cortes listos para facturar.'
  },
  {
    version: '1.13.2',
    kind: 'fix',
    area: 'Servicios de calibración',
    title: 'Novedades para equipos que no se encontraron o no se van a hacer',
    detail:
      'Al registrar una novedad solo aparecían los ítems que ya tenían cantidades calibradas. Ahora salen todos los ítems del servicio, también los que siguen programados, menos los que ya tienen una novedad. Al elegir «Ítem no recibido», la cantidad recibida empieza en 0 y debe ser menor que la cotizada.'
  },
  {
    version: '1.13.1',
    kind: 'fix',
    area: 'Servicios de calibración',
    title: 'La ODS muestra la dirección correcta',
    detail:
      'En el PDF de la ODS, la dirección del servicio salía como el nombre de la sede (por ejemplo «Principal»). Ahora aparece la misma dirección y ciudad que en la cotización. Si el servicio es en una sede distinta a la Principal, la ODS lo indica con el nombre de la sede y su dirección. En «Datos del servicio» siempre aparece la dirección del cliente, y la de la sede solo en ese recuadro. Si esa sede no tiene dirección registrada, la cotización y la ODS lo avisan en lugar de mostrar la del cliente como si fuera de la sede.'
  },
  {
    version: '1.13.0',
    kind: 'new',
    area: 'Mantenimiento biomédico',
    title: 'Nuevo: cotizaciones de mantenimiento',
    detail:
      'Se pueden crear ofertas de mantenimiento de equipos biomédicos con el encabezado de Cibmedics o de Metromedics, descargarlas en PDF y llevar su estado. El catálogo de servicios se puede cargar desde Excel y, al aprobar una cotización, se puede adjuntar la orden de trabajo.'
  },
  {
    version: '1.12.0',
    kind: 'new',
    area: 'Ajustes',
    title: 'Nueva pantalla «Novedades»',
    detail:
      'Los administradores pueden ver en Ajustes › Novedades qué cambió en la plataforma.'
  },
  {
    version: 'anterior',
    date: '2026-11-28',
    kind: 'new',
    area: 'Mantenimiento',
    title: 'El cliente puede firmar al completar el ticket',
    detail:
      'Al completar un ticket se puede recoger ahí mismo la firma del cliente, con su nombre y cargo. Es opcional. Enseguida se abre el reporte técnico: se puede llenar en ese momento o cerrar y hacerlo después. Si el cliente ya firmó, el reporte se guarda una sola vez.'
  },
  {
    version: 'anterior',
    date: '2026-11-28',
    kind: 'improvement',
    area: 'Servicios de calibración',
    title: 'Ítems del corte listos para facturar',
    detail:
      'La ventana de ítems del corte usa el mismo orden y numeración de la cotización y muestra valor unitario, IVA y totales. Se puede copiar cada valor o la tabla completa. Quien no ve precios solo ve número, descripción y cantidad.'
  },
  {
    version: 'anterior',
    date: '2026-11-26',
    kind: 'fix',
    area: 'Usuarios y certificados',
    title: 'Mensajes más claros cuando algo no se puede hacer',
    detail:
      'Si no se puede eliminar, editar o desactivar un usuario, o falla la descarga de un certificado en PDF, ahora se muestra el motivo.'
  },
  {
    version: 'anterior',
    date: '2026-11-20',
    kind: 'fix',
    area: 'Servicios de calibración',
    title: 'Ya se puede registrar una decisión con la fecha de hoy',
    detail:
      'Al aprobar, rechazar o facturar con la fecha del día ya no aparece el aviso de que la fecha está en el futuro.'
  },
  {
    version: 'anterior',
    date: '2026-11-20',
    kind: 'fix',
    area: 'Equipos y Mantenimiento',
    title: 'Escribir una fecha a mano ya no produce errores',
    detail:
      'Al crear un equipo o filtrar tickets por fecha se puede teclear la fecha sin que la pantalla falle mientras está incompleta.'
  }
]
