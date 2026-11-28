import { Navigate, Route, Routes } from 'react-router-dom'
import Shell from './components/Shell'
import Profile from './pages/Profile'
import { AppPage } from './pages/AppPage'
import { navItems } from './data'

export default function App() {
  return <Routes>
    <Route element={<Shell/>}>
      <Route index element={<Navigate to="/profile" replace/>}/>
      <Route path="/profile" element={<Profile/>}/>
      {navItems.filter(item => item.path !== '/profile').map(item => <Route key={item.path} path={item.path.slice(1)} element={<AppPage/>}/>)}
      <Route path="rooms/:roomId" element={<AppPage/>}/>
      <Route path="/games/:game" element={<AppPage/>}/>
      <Route path="*" element={<Navigate to="/casino" replace/>}/>
    </Route>
  </Routes>
}
