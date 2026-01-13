# PowerShell script to fetch Keycloak SAML certificate
# Usage: .\scripts\fetch-keycloak-cert.ps1

$KeycloakUrl = if ($env:KEYCLOAK_URL) { $env:KEYCLOAK_URL } else { "http://localhost:8080" }
$Realm = if ($env:REALM) { $env:REALM } else { "demo" }
$OutputFile = if ($env:OUTPUT_FILE) { $env:OUTPUT_FILE } else { "backend\certs\keycloak.crt" }

Write-Host "Fetching Keycloak SAML certificate..."
Write-Host "Keycloak URL: $KeycloakUrl"
Write-Host "Realm: $Realm"
Write-Host "Output: $OutputFile"

$MetadataUrl = "$KeycloakUrl/realms/$Realm/protocol/saml/descriptor"

Write-Host "Downloading metadata from $MetadataUrl..."

try {
    $metadata = Invoke-WebRequest -Uri $MetadataUrl -UseBasicParsing | Select-Object -ExpandProperty Content
    
    # Extract certificate using regex
    if ($metadata -match '<ds:X509Certificate>([^<]+)</ds:X509Certificate>') {
        $certBase64 = $matches[1]
        
        # Format certificate with line breaks (64 chars per line)
        $certFormatted = "-----BEGIN CERTIFICATE-----`n"
        for ($i = 0; $i -lt $certBase64.Length; $i += 64) {
            $length = [Math]::Min(64, $certBase64.Length - $i)
            $certFormatted += $certBase64.Substring($i, $length) + "`n"
        }
        $certFormatted += "-----END CERTIFICATE-----`n"
        
        # Ensure directory exists
        $outputDir = Split-Path -Parent $OutputFile
        if (-not (Test-Path $outputDir)) {
            New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
        }
        
        # Write certificate to file
        $certFormatted | Out-File -FilePath $OutputFile -Encoding ASCII -NoNewline
        
        Write-Host "✓ Certificate saved to $OutputFile" -ForegroundColor Green
    } else {
        Write-Host "✗ Failed to extract certificate from metadata" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "✗ Failed to fetch certificate: $_" -ForegroundColor Red
    Write-Host "Make sure Keycloak is running and accessible at $KeycloakUrl"
    exit 1
}
