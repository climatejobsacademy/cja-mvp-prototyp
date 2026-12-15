#!/usr/bin/env bash
# Tägliche Pilot-Auswertung Modul IV: nur lesend, nur aggregiert, keine Personen.
# Aufruf: scripts/pilot-auswertung.sh <staging|production> "<Kohorte>" "<Domain-Muster der Trainer oder ->" [ab=2027-01-04]
# Passwort nur aus dem Schlüsselbund (cja-db-irl = Staging, cja-db-fra = Production).
set -euo pipefail
ziel="${1:?staging|production}"; kohorte="${2:?Kohorte}"; traeger="${3:--}"; ab="${4:-2027-01-04}"
case "$ziel" in
  staging)    schl=cja-db-irl; ref=keijrwvegmwgpvprpoxa; host=aws-1-eu-west-1.pooler.supabase.com ;;
  production) schl=cja-db-fra; ref=vqfnmkcfjsudsujiuoqm; host=aws-1-eu-central-1.pooler.supabase.com ;;
  *) echo "Ziel: staging oder production" >&2; exit 2 ;;
esac
cd "$(dirname "$0")/.."
for f in pilot_kennzahlen_modul4 pruefung_auswertung praxis_auswertung lern_ereignis_auswertung; do
  echo; echo "######## $f"
  PGPASSWORD="$(security find-generic-password -s "$schl" -w)" psql \
    "host=$host port=5432 dbname=postgres user=postgres.$ref sslmode=require" \
    -X -A -F ' | ' -v ON_ERROR_STOP=1 -v kohorte="$kohorte" -v traeger="$traeger" -v ab="$ab" \
    -f "scripts/sql/$f.sql"
done
