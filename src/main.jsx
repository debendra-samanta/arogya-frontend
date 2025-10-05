import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import { AuthProvider } from './contexts/AuthContext'
import App from './App.jsx'
import Login from './pages/Login.jsx'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home.jsx'
import Sales from './pages/Sales.jsx'
import Bills from './pages/Bills.jsx'
import OldBills from './pages/OldBills.jsx'

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <App />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Home /> },
      { path: 'sales', element: <Sales /> },
      { path: 'bills', element: <Bills /> },
      { path: 'oldbills', element: <OldBills /> },
    ],
  },
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>,
)
