import { useState, useEffect } from 'react'
import { getUserInfo, logout } from '../services/auth'
import './Dashboard.css'

interface UserInfo {
  username: string
  email?: string
  firstName?: string
  lastName?: string
  attributes?: Record<string, any>
}

interface DashboardProps {
  setIsAuthenticated: (value: boolean) => void
}

const Dashboard = ({ setIsAuthenticated }: DashboardProps) => {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getUserInfo()
      .then((data) => {
        setUserInfo(data)
        setLoading(false)
      })
      .catch(() => {
        setLoading(false)
      })
  }, [])

  const handleLogout = async () => {
    try {
      await logout()
      setIsAuthenticated(false)
    } catch (err) {
      console.error('Logout error:', err)
    }
  }

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="dashboard-card">
          <p>Loading user information...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <h1>Welcome to Dashboard</h1>
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </div>

        {userInfo && (
          <div className="user-info">
            <h2>User Information</h2>
            <div className="info-item">
              <strong>Username:</strong> {userInfo.username}
            </div>
            {userInfo.email && (
              <div className="info-item">
                <strong>Email:</strong> {userInfo.email}
              </div>
            )}
            {(userInfo.firstName || userInfo.lastName) && (
              <div className="info-item">
                <strong>Name:</strong> {userInfo.firstName || ''} {userInfo.lastName || ''}
              </div>
            )}
            {userInfo.attributes && Object.keys(userInfo.attributes).length > 0 && (
              <div className="attributes-section">
                <h3>Additional Attributes</h3>
                <pre>{JSON.stringify(userInfo.attributes, null, 2)}</pre>
              </div>
            )}
          </div>
        )}

        <div className="success-message">
          <p>✓ Successfully authenticated via SAML!</p>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
