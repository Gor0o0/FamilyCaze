import {PokerSessionsProvider} from './features/spectator-alpha/PokerSessions'
import {Navigate,Route,Routes} from 'react-router-dom'
import {HostedRoomPage,WatchProvider,WatchRoomPage} from './features/spectator-alpha/SpectatorAlpha'
import {RoomHistoryProvider} from './features/spectator-alpha/RoomHistory'
import {EquippedCharacterProvider} from './features/characters/EquippedCharacter'
import {ProfileFrameProvider} from './features/profile-frames/ProfileFrames'
import {NetworkProvider} from './features/network-rooms/client'
import {SeatOffers} from './features/network-rooms/SeatOffers'
import {LiveRoomPage} from './features/network-rooms/LiveRoom'
import {PracticePage} from './features/network-rooms/PracticePage'
import Shell from './components/Shell'
import {ReferenceDesktop} from './pages/ReferenceDesktop'

export default function App() {
  return <EquippedCharacterProvider><ProfileFrameProvider><NetworkProvider><PokerSessionsProvider><RoomHistoryProvider><WatchProvider><SeatOffers/><Routes>
    <Route element={<Shell/>}>
      <Route index element={<Navigate to="/profile" replace/>}/>
      <Route path="rooms/alpha" element={<Navigate to="/rooms/practice" replace/>}/>
      <Route path="rooms/practice" element={<PracticePage/>}/>
      <Route path="rooms/practice/:id" element={<WatchRoomPage/>}/>
      <Route path="rooms/live/:id" element={<LiveRoomPage/>}/>
      <Route path="rooms/invite/:id" element={<LiveRoomPage/>}/>
      <Route path="rooms/invite/:id/:inviteKey" element={<LiveRoomPage/>}/>
      <Route path="rooms/host/:id/:instance" element={<HostedRoomPage/>}/>
      <Route path="rooms/host/:id" element={<HostedRoomPage/>}/>
      <Route path="*" element={<ReferenceDesktop/>}/>
    </Route>
  </Routes></WatchProvider></RoomHistoryProvider></PokerSessionsProvider></NetworkProvider></ProfileFrameProvider></EquippedCharacterProvider>
}
