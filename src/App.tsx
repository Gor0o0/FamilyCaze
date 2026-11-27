import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Shell, { WindowPanel } from './components/Shell'
import Profile from './pages/Profile'
import { navItems } from './data'

function SectionStub() {
  const location = useLocation()
  const section = navItems.find(item => item.path === location.pathname)
  return <div className="stub-page"><WindowPanel title={section?.label ?? 'Caze.exe'}><div className="stub-content"><span className="stub-icon">{section ? <section.icon size={35}/> : '✨'}</span><h1>{section?.label ?? 'Welcome to Caze.exe'}</h1><p>This section is ready for its next screen. The shared Caze.exe desktop shell and navigation are active.</p><span className="stub-badge">FRONTEND PREVIEW · DEMO</span></div></WindowPanel></div>
}

export default function App() {
  return <Routes><Route element={<Shell/>}><Route index element={<Navigate to="/profile" replace/>}/><Route path="/profile" element={<Profile/>}/>{navItems.filter(item=>item.path!=='/profile').map(item=><Route key={item.path} path={item.path.slice(1)} element={<SectionStub/>}/>)}<Route path="*" element={<SectionStub/>}/></Route></Routes>
}
