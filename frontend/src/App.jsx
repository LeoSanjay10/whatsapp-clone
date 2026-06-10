import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import CallManager from './components/call/CallManager'

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <CallManager />
    </>
  )
}
