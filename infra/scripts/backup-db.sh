#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$BACKUP_DIR"

echo "[1/2] Backing up TimescaleDB..."
docker exec physiotwin-timescaledb pg_dump -U physiotwin -Fc physiotwin > "${BACKUP_DIR}/timescaledb_${TIMESTAMP}.dump"

echo "[2/2] Backing up Neo4j database..."
docker exec physiotwin-neo4j neo4j-admin database dump neo4j --to-path=/tmp --overwrite-destination=true
docker cp physiotwin-neo4j:/tmp/neo4j.dump "${BACKUP_DIR}/neo4j_${TIMESTAMP}.dump"

echo "Backup complete in ${BACKUP_DIR} (timestamp ${TIMESTAMP})."
echo "Encrypt off-host backups with age/gpg before archival!"
