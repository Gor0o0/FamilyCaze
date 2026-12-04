import { Navigate, Route, Routes } from 'react-router-dom'
import Shell from './components/Shell'
import { ReferenceDesktop } from './pages/ReferenceDesktop'

export default function App() {
  return <Routes>
    <Route element={<Shell/>}>
      <Route index element={<Navigate to="/profile" replace/>}/>
      <Route path="*" element={<ReferenceDesktop/>}/>
    </Route>
  </Routes>
}
