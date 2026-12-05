import { Navigate, Route, Routes } from 'react-router-dom'
import { DemoSessionProvider, SessionDemoCatalog, SessionDemoRoom } from './features/session-alpha/DemoSessions'
import Shell from './components/Shell'
import { ReferenceDesktop } from './pages/ReferenceDesktop'

export default function App() {
  return <DemoSessionProvider><Routes>
    <Route element={<Shell/>}>
      <Route index element={<Navigate to="/profile" replace/>}/>
      <Route path="rooms/alpha" element={<SessionDemoCatalog/>}/>
      <Route path="rooms/session/:sessionId" element={<SessionDemoRoom/>}/>
      <Route path="*" element={<ReferenceDesktop/>}/>
    </Route>
  </Routes></DemoSessionProvider>
}
