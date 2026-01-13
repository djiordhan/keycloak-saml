import express from 'express'
import passport from 'passport'
import { getSamlStrategy } from '../config/saml'
import crypto from 'crypto'
import zlib from 'zlib'

const router = express.Router()

// Helper function to generate SAML AuthnRequest
function generateSamlRequest(issuer: string, acsUrl: string): string {
  const id = '_' + crypto.randomBytes(21).toString('base64').replace(/[^a-zA-Z0-9]/g, '')
  const issueInstant = new Date().toISOString()
  
  const samlRequest = `<?xml version="1.0"?>
<samlp:AuthnRequest xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol"
                     xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion"
                     ID="${id}"
                     Version="2.0"
                     IssueInstant="${issueInstant}"
                     AssertionConsumerServiceURL="${acsUrl}"
                     ProtocolBinding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST">
  <saml:Issuer>${issuer}</saml:Issuer>
  <samlp:NameIDPolicy Format="urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress"
                      AllowCreate="true"/>
</samlp:AuthnRequest>`
  
  // Deflate (compress) and then base64 encode (SAML spec requirement for HTTP-Redirect)
  const deflated = zlib.deflateRawSync(Buffer.from(samlRequest, 'utf8'))
  return deflated.toString('base64')
}

// Initiate SAML login - return redirect URL
router.get('/saml/login', (req, res) => {
  const samlStrategy = getSamlStrategy()
  if (!samlStrategy) {
    return res.status(500).json({ error: 'SAML strategy not configured' })
  }
  
  try {
    const entryPoint = process.env.SAML_ENTRY_POINT || 'http://localhost:8080/realms/demo/protocol/saml'
    const callbackUrl = process.env.SAML_CALLBACK_URL || 'http://localhost:5000/api/auth/saml/acs'
    const issuer = process.env.SAML_ISSUER || 'keycloak-saml-demo'
    
    // Generate SAML AuthnRequest manually
    const samlRequest = generateSamlRequest(issuer, callbackUrl)
    
    // Construct the full redirect URL
    const redirectUrl = `${entryPoint}?SAMLRequest=${encodeURIComponent(samlRequest)}&RelayState=${encodeURIComponent(callbackUrl)}`
    
    res.json({ redirectUrl })
  } catch (error: any) {
    console.error('Error generating SAML request:', error)
    res.status(500).json({ 
      error: 'Failed to generate SAML request', 
      details: error.message 
    })
  }
})

// SAML Assertion Consumer Service (ACS) - receives SAML response
router.post(
  '/saml/acs',
  passport.authenticate('saml', {
    failureRedirect: '/login',
    failureFlash: true,
    session: true,
  }),
  (req, res) => {
    // Successful authentication
    // Redirect to frontend with success
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000'
    res.redirect(`${frontendUrl}/dashboard`)
  }
)

// Get SAML metadata (for Keycloak configuration)
router.get('/saml/metadata', (req, res) => {
  const samlStrategy = getSamlStrategy()
  if (samlStrategy && samlStrategy.generateServiceProviderMetadata) {
    res.type('application/xml')
    res.send(samlStrategy.generateServiceProviderMetadata())
  } else {
    res.status(500).json({ error: 'SAML metadata not available' })
  }
})

// Check authentication status
router.get('/status', (req, res) => {
  res.json({
    authenticated: req.isAuthenticated(),
  })
})

// Get current user info
router.get('/user', (req, res) => {
  if (req.isAuthenticated() && req.user) {
    res.json(req.user)
  } else {
    res.status(401).json({ error: 'Not authenticated' })
  }
})

// Logout
router.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err)
    }
    req.session.destroy((err) => {
      if (err) {
        return next(err)
      }
      res.clearCookie('connect.sid')
      res.json({ success: true })
    })
  })
})

export default router
