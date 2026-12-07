import { Navigate, Route, Routes } from 'react-router-dom'
import { DemoSessionProvider, SessionDemoCatalog, SessionDemoRoom } from './features/session-alpha/DemoSessions'
import { HostedRoomPage, WatchProvider, WatchRoomPage } from './features/spectator-alpha/SpectatorAlpha'
import { InviteToastRack, RoomInvitesProvider, RoomInvitePage } from './features/spectator-alpha/RoomInvites'
import { RoomHistoryProvider } from './features/spectator-alpha/RoomHistory'
import Shell from './components/Shell'
import { ReferenceDesktop } from './pages/ReferenceDesktop'

export default function App() {
  return <DemoSessionProvider><RoomHistoryProvider><WatchProvider><RoomInvitesProvider><Routes>
    <Route element={<Shell/>}>
      <Route index element={<Navigate to="/profile" replace/>}/>
      <Route path="rooms/alpha" element={<SessionDemoCatalog/>}/>
      <Route path="rooms/invite/:id" element={<RoomInvitePage/>}/>
      <Route path="rooms/host/:id" element={<HostedRoomPage/>}/>
      <Route path="rooms/watch/:id" element={<WatchRoomPage/>}/>
      <Route path="rooms/session/:sessionId" element={<SessionDemoRoom/>}/>
      <Route path="*" element={<ReferenceDesktop/>}/>
    </Route>
  </Routes><InviteToastRack/></RoomInvitesProvider></WatchProvider></RoomHistoryProvider></DemoSessionProvider>
}
