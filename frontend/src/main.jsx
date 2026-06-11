// [COMPLETE] React 19 entry. Wires Redux, React Query, Router.
import React from 'react'
import { createRoot } from 'react-dom/client'

// Apply saved theme before first paint to prevent flash of wrong theme
const _savedTheme = localStorage.getItem('wa_theme') || 'dark'
document.documentElement.className = _savedTheme === 'light' ? 'theme-light' : 'theme-dark'
import { Provider } from 'react-redux'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { store } from './store'
import App from './App'
import { SocketProvider } from './contexts/SocketContext'
import './styles/index.css'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
})

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <SocketProvider>
          <App />
        </SocketProvider>
      </QueryClientProvider>
    </Provider>
  </React.StrictMode>
)
