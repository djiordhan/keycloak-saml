import passport from 'passport'
import { Strategy as SamlStrategy } from 'passport-saml'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let samlStrategyInstance: SamlStrategy | null = null

export const setupSamlStrategy = () => {
  // Load certificate: try SAML_CERT env var first, then default location
  let cert: string | undefined = undefined
  if (process.env.SAML_CERT) {
    cert = loadCertFromPath(process.env.SAML_CERT)
  }
  if (!cert) {
    cert = getKeycloakCert()
  }
  
  // Log certificate status (helpful for debugging)
  if (cert) {
    console.log('✓ SAML certificate loaded successfully')
  } else {
    console.warn('⚠ SAML certificate not found. The app will attempt to fetch it from Keycloak metadata.')
    console.warn('  For production, it is recommended to provide the certificate explicitly.')
  }
  
  samlStrategyInstance = new SamlStrategy(
    {
      entryPoint: process.env.SAML_ENTRY_POINT || 'http://localhost:8080/realms/demo/protocol/saml',
      issuer: process.env.SAML_ISSUER || 'keycloak-saml-demo',
      callbackUrl: process.env.SAML_CALLBACK_URL || 'http://localhost:5000/api/auth/saml/acs',
      cert: cert,
      identifierFormat: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
      signatureAlgorithm: 'sha256',
      acceptedClockSkewMs: 5000,
    },
    (profile, done) => {
      // This is called after successful SAML authentication
      return done(null, {
        id: profile.nameID || profile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'],
        username: profile.nameID || profile.email || profile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'],
        email: profile.email || profile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'],
        firstName: profile.firstName || profile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname'],
        lastName: profile.lastName || profile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname'],
        attributes: profile,
      })
    }
  )

  passport.use('saml', samlStrategyInstance)

  passport.serializeUser((user: any, done) => {
    done(null, user)
  })

  passport.deserializeUser((user: any, done) => {
    done(null, user)
  })
}

export const getSamlStrategy = (): SamlStrategy | null => {
  return samlStrategyInstance
}

// Helper function to get Keycloak certificate
// In production, you should fetch this from Keycloak's metadata endpoint
function getKeycloakCert(): string | undefined {
  // Try default location: backend/certs/keycloak.crt
  const defaultCertPath = path.join(__dirname, '../../certs/keycloak.crt')
  if (fs.existsSync(defaultCertPath)) {
    try {
      return fs.readFileSync(defaultCertPath, 'utf8')
    } catch (error) {
      console.warn('Failed to read certificate from default location:', error)
    }
  }
  // Return undefined to allow passport-saml to fetch from metadata
  // This is acceptable for development, but not recommended for production
  return undefined
}

// Helper function to load certificate from path (handles both relative and absolute paths)
function loadCertFromPath(certPath: string): string | undefined {
  if (!certPath || certPath.trim() === '') {
    return undefined
  }
  
  // If it's an absolute path, use it directly
  // If it's a relative path, resolve it relative to backend directory
  const resolvedPath = path.isAbsolute(certPath) 
    ? certPath 
    : path.join(__dirname, '../..', certPath)
  
  if (fs.existsSync(resolvedPath)) {
    try {
      return fs.readFileSync(resolvedPath, 'utf8')
    } catch (error) {
      console.error('Failed to read certificate from', resolvedPath, ':', error)
      return undefined
    }
  } else {
    console.warn('Certificate file not found at:', resolvedPath)
    return undefined
  }
}
