import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
})

export interface SamlLoginResponse {
  redirectUrl: string
}

export interface UserInfo {
  username: string
  email?: string
  firstName?: string
  lastName?: string
  attributes?: Record<string, any>
}

export const initiateSamlLogin = async (): Promise<SamlLoginResponse> => {
  const response = await api.get<SamlLoginResponse>('/auth/saml/login')
  return response.data
}

export const checkAuthStatus = async (): Promise<boolean> => {
  try {
    const response = await api.get('/auth/status')
    return response.data.authenticated
  } catch {
    return false
  }
}

export const getUserInfo = async (): Promise<UserInfo> => {
  const response = await api.get<UserInfo>('/auth/user')
  return response.data
}

export const logout = async (): Promise<void> => {
  await api.post('/auth/logout')
}
