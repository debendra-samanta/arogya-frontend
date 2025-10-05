import { createContext, useContext, useState, useEffect } from 'react'
import apiService from '../services/api'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    // Check if user is already authenticated on app load
    const checkAuth = () => {
      const authenticated = apiService.isAuthenticated()
      setIsAuthenticated(authenticated)
      setIsLoading(false)
      
      if (authenticated) {
        // You can fetch user details here if needed
        setUser({ email: 'admin@example.com' }) // For now, just set a default user
      }
    }

    checkAuth()
  }, [])

  const login = async (email, password) => {
    try {
      setIsLoading(true)
      const response = await apiService.login(email, password)
      
      // Store the token and expiry
      apiService.setAuthToken(response.token, response.expiresIn)
      
      // Update auth state
      setIsAuthenticated(true)
      setUser({ email })
      
      return { success: true }
    } catch (error) {
      console.error('Login failed:', error)
      return { 
        success: false, 
        error: error.message || 'Login failed. Please check your credentials.' 
      }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    apiService.logout()
    setUser(null)
    setIsAuthenticated(false)
  }

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}