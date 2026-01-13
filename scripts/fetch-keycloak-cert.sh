#!/bin/bash

# Script to fetch Keycloak SAML certificate
# Usage: ./scripts/fetch-keycloak-cert.sh

KEYCLOAK_URL="${KEYCLOAK_URL:-http://localhost:8080}"
REALM="${REALM:-demo}"
OUTPUT_FILE="${OUTPUT_FILE:-backend/certs/keycloak.crt}"

echo "Fetching Keycloak SAML certificate..."
echo "Keycloak URL: $KEYCLOAK_URL"
echo "Realm: $REALM"
echo "Output: $OUTPUT_FILE"

# Fetch the realm's SAML metadata
METADATA_URL="$KEYCLOAK_URL/realms/$REALM/protocol/saml/descriptor"

echo "Downloading metadata from $METADATA_URL..."

# Download metadata and extract certificate
curl -s "$METADATA_URL" | \
  grep -oP '(?<=<ds:X509Certificate>)[^<]+' | \
  sed 's/\(.\{64\}\)/\1\n/g' | \
  sed '1s/^/-----BEGIN CERTIFICATE-----\n/' | \
  sed '$s/$/\n-----END CERTIFICATE-----\n/' > "$OUTPUT_FILE"

if [ -s "$OUTPUT_FILE" ]; then
  echo "✓ Certificate saved to $OUTPUT_FILE"
else
  echo "✗ Failed to fetch certificate"
  echo "Make sure Keycloak is running and accessible at $KEYCLOAK_URL"
  exit 1
fi
