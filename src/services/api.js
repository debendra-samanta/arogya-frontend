const BASE_URL = 'https://arogya-backend-six.vercel.app'

class ApiService {
  constructor() {
    this.baseURL = BASE_URL
  }

  // Helper method to get headers with auth token
  getHeaders(includeAuth = true) {
    const headers = {
      'Content-Type': 'application/json',
    }
    
    if (includeAuth) {
      const token = localStorage.getItem('authToken')
      if (token) {
        headers.Authorization = `Bearer ${token}`
      }
    }
    
    return headers
  }

  // Generic request method
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const config = {
      headers: this.getHeaders(options.includeAuth !== false),
      ...options,
    }

    try {
      const response = await fetch(url, config)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
      }
      
      return await response.json()
    } catch (error) {
      console.error('API request failed:', error)
      throw error
    }
  }

  // Auth endpoints
  async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      includeAuth: false,
      body: JSON.stringify({ email, password }),
    })
  }

  async logout() {
    // Clear token from localStorage
    localStorage.removeItem('authToken')
    localStorage.removeItem('tokenExpiry')
  }

  // Check if user is authenticated
  isAuthenticated() {
    const token = localStorage.getItem('authToken')
    const expiry = localStorage.getItem('tokenExpiry')
    
    if (!token || !expiry) {
      return false
    }
    
    // Check if token is expired
    const now = new Date().getTime()
    const tokenExpiry = new Date(expiry).getTime()
    
    if (now >= tokenExpiry) {
      this.logout()
      return false
    }
    
    return true
  }

  // Store auth token and expiry
  setAuthToken(token, expiresIn) {
    localStorage.setItem('authToken', token)
    
    // Calculate expiry time
    const now = new Date()
    const expiryTime = new Date(now.getTime() + this.parseExpiryTime(expiresIn))
    localStorage.setItem('tokenExpiry', expiryTime.toISOString())
  }

  // Parse expiry time string (e.g., "18h", "7d", "30m")
  parseExpiryTime(expiresIn) {
    const timeStr = expiresIn.toLowerCase()
    const timeValue = parseInt(timeStr)
    const timeUnit = timeStr.replace(timeValue.toString(), '')
    
    switch (timeUnit) {
      case 'h':
        return timeValue * 60 * 60 * 1000 // hours to milliseconds
      case 'd':
        return timeValue * 24 * 60 * 60 * 1000 // days to milliseconds
      case 'm':
        return timeValue * 60 * 1000 // minutes to milliseconds
      case 's':
        return timeValue * 1000 // seconds to milliseconds
      default:
        return 18 * 60 * 60 * 1000 // default to 18 hours
    }
  }
}

// Create and export a singleton instance
const apiService = new ApiService()
export default apiService
