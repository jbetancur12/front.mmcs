/**
 * Novedades sin versión (src/constants/releaseNotes.ts).
 *
 *   node scripts/release-notes.mjs --check   # falla si queda alguna pendiente (lo corre antes de publicar)
 *
 * La versión se asigna con scripts/update-version.js.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PENDING = /version: 'pendiente'/g
const DATES =
  /(export const RELEASE_DATES: Record<string, string> = \{)(\s*\})?/

export const countPending = (source) => source.match(PENDING)?.length ?? 0

/** Pone `version` a las pendientes y anota su fecha. Sin pendientes no cambia nada. */
export const stampPending = (source, version, date) => {
  if (countPending(source) === 0) return source
  if (!DATES.test(source)) throw new Error('No se encontró RELEASE_DATES')
  // Sin coma final, como lo pide Prettier
  return source
    .replace(PENDING, `version: '${version}'`)
    .replace(DATES, (_, open, empty) => {
      const entry = `  '${version}': '${date}'`
      return empty ? [open, entry, '}'].join('\n') : `${open}\n${entry},`
    })
}

export const NOTES_PATH = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/constants/releaseNotes.ts'
)

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pending = countPending(fs.readFileSync(NOTES_PATH, 'utf8'))
  if (pending > 0) {
    console.error(
      `Hay ${pending} novedad(es) sin versión: no se puede publicar.\n` +
        'Prepara la versión: npm run version:patch (o version:minor), revisa la lista y haz commit.'
    )
    process.exit(1)
  }
  console.log('Novedades: ninguna pendiente de versión.')
}
