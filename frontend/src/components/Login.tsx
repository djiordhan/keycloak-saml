import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { initiateSamlLogin } from '../services/auth'
import './Login.css'

const Login = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const handleSamlLogin = async () => {
    setLoading(true)
    setError(null)
    
    try {
      const response = await initiateSamlLogin()
      if (response.redirectUrl) {
        // Redirect to Keycloak SAML login
        window.location.href = response.redirectUrl
      } else {
        setError('Failed to initiate SAML login')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Keycloak SAML Demo</h1>
        <p className="subtitle">Sign in using SAML authentication</p>
        
        {error && <div className="error-message">{error}</div>}
        
        <button 
          onClick={handleSamlLogin} 
          disabled={loading}
          className="saml-button"
        >
          {loading ? 'Redirecting...' : 'Sign in with SAML'}
        </button>
        
        <div className="info-box">
          <h3>About this demo:</h3>
          <ul>
            <li>Uses Keycloak as the SAML Identity Provider</li>
            <li>Demonstrates SAML 2.0 authentication flow</li>
            <li>Secure session management</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Login
