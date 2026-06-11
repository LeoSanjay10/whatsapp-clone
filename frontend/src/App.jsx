import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import CallManager from './components/call/CallManager'
import GroupCallManager from './components/groupcall/GroupCallManager'

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <CallManager />
      <GroupCallManager />
    </>
  )
}
