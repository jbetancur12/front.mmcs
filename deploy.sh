#!/bin/bash
# Despliegue del front: build local -> subida comprimida -> publicación con swap atómico.
# Rollback: ssh al servidor y ver "ROLLBACK" al final de este archivo.
set -euo pipefail

SERVER="metromedics@209.97.156.169"
REMOTE_BASE="/home/metromedics/mmcs/frontend"
WEB_ROOT="/var/www/app.metromedics.co/html"
KEEP_BUILDS=5
KEEP_ASSET_DAYS=14
BACKEND_DIR="/home/metromedics/mmcs/backend"

TIMESTAMP=$(date +"%Y%m%d-%H%M%S")

# No se publica con novedades sin versión
node scripts/release-notes.mjs --check

# Evita desplegar un dist viejo si el build falla
rm -rf dist
echo "Ejecutando 'build'..."
npm run build
echo

if [ ! -f "dist/index.html" ]; then
  echo "dist/index.html no existe. El build no se generó correctamente."
  exit 1
fi

echo "Subiendo 'dist' comprimido al servidor (build$TIMESTAMP)..."
tar czf - dist | ssh "$SERVER" "set -e; mkdir -p $REMOTE_BASE/build$TIMESTAMP && tar xzf - -C $REMOTE_BASE/build$TIMESTAMP --strip-components=1"

# Commit publicado hasta ahora (lo dice el propio sitio, así vale también tras un rollback)
PREV_COMMIT=$(ssh "$SERVER" "cat $WEB_ROOT/version.json 2>/dev/null" |
  grep -o '"commit":"[0-9a-f]*"' | cut -d'"' -f4 || true)

echo "Publicando en el servidor..."
ssh "$SERVER" bash -s -- "$TIMESTAMP" "$REMOTE_BASE" "$WEB_ROOT" "$KEEP_BUILDS" "$KEEP_ASSET_DAYS" << 'EOF'
set -euo pipefail
TS="$1"; BASE="$2"; ROOT="$3"; KEEP_BUILDS="$4"; KEEP_DAYS="$5"
NEW="$ROOT.new"
PREV="$ROOT.prev"

# 1. Preparar el sitio nuevo al lado (mismo filesystem)
rm -rf "$NEW"
cp -a "$BASE/build$TS" "$NEW"

# 2. Conservar assets de builds anteriores (hash distinto) para que las pestañas
#    abiertas no den 404 en chunks lazy. -n no pisa los nuevos; -p conserva fecha.
if [ -d "$ROOT/assets" ]; then
  mkdir -p "$NEW/assets"
  cp -n -p "$ROOT"/assets/* "$NEW/assets/" 2>/dev/null || true
  find "$NEW/assets" -type f -mtime +"$KEEP_DAYS" -delete
fi

# 3. Swap (dos renames consecutivos, sin ventana de sitio vacío)
rm -rf "$PREV"
if [ -d "$ROOT" ]; then mv "$ROOT" "$PREV"; fi
mv "$NEW" "$ROOT"

echo "Build publicado:"
ls -1 "$ROOT"/assets/index-*.js 2>/dev/null | tail -n 1

# 4. Podar builds antiguos (solo carpetas build*)
cd "$BASE"
ls -dt build*/ 2>/dev/null | tail -n +"$((KEEP_BUILDS + 1))" | xargs -r rm -rf
EOF

# Anota el despliegue en el historial (panel «Despliegues») con el script del API, que está en
# el mismo servidor. Nunca hace fallar el despliegue: el sitio ya quedó publicado.
register_deploy() {
  local commit version total=0 range=""
  commit=$(git rev-parse HEAD) || return 1
  version=$(node -p "require('./package.json').version") || return 1
  # Sin commit anterior (primer registro) o que este clon no conoce: se anota sin lista de cambios
  if [ -n "$PREV_COMMIT" ] && git cat-file -e "$PREV_COMMIT^{commit}" 2>/dev/null; then
    range="$PREV_COMMIT..$commit"
    total=$(git rev-list --count --no-merges "$range") || return 1
  fi
  # «;» tras nvm.sh: en el servidor sale con código 3 aunque deje nvm cargado
  {
    if [ -n "$range" ]; then
      git log --no-merges -n 500 --pretty=format:%H%x09%cI%x09%s "$range"
    fi
  } | ssh "$SERVER" "bash -c '. \$HOME/.nvm/nvm.sh; nvm use 24 >/dev/null && cd $BACKEND_DIR && timeout 60 node scripts/register-deploy.mjs --app=front --from=$PREV_COMMIT --to=$commit --total=$total --version=$version'"
}
register_deploy || echo "AVISO: el despliegue no quedó anotado en el historial."

echo "Despliegue OK: build$TIMESTAMP"

# ROLLBACK (inmediato, al sitio anterior):
#   ssh metromedics@209.97.156.169 'cd /var/www/app.metromedics.co && mv html html.bad && mv html.prev html && rm -rf html.bad'
# O re-publicar un build guardado:
#   ssh ... 'rsync -a --delete /home/metromedics/mmcs/frontend/build<TS>/ /var/www/app.metromedics.co/html/'
