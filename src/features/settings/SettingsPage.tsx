import { ChevronRight, LogOut, Monitor, Shield, SlidersHorizontal, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useEquippedCharacter } from '../characters/EquippedCharacter'
import { useNetworkRooms } from '../network-rooms/client'
import { ProfilePortrait } from '../profile-frames/ProfileFrames'
import { useDevicePreferences } from './DevicePreferences'
import { defaults, startPages, type Preferences } from './preferences'
import './settings.css'

function Panel({ title, children }: { title: ReactNode; children: ReactNode }) {
  return <section className="page-panel device-settings-panel">
    <h2 className="page-panel-head"><span>{title}</span></h2>
    <div className="device-settings-inner">{children}</div>
  </section>
}

export function SettingsPage() {
  const { settings, update, saved } = useDevicePreferences()
  const { character } = useEquippedCharacter()
  const { directory, error } = useNetworkRooms()
  return <div className="reference-page settings-reference-page device-settings-page">
    <div className="device-settings-scroll" data-caze-scroll="">
      <div className="placeholder-banner settings-hero"><div className="art-placeholder" aria-hidden="true"/></div>
      <div className="device-settings-grid">
        <Panel title={<><Monitor size={15}/> Appearance</>}>
          <div className="device-settings-row">
            <label htmlFor="settings-header-art"><b>Header artwork</b><small>Show the city and mascot in the app header.</small></label>
            <button type="button" className={'device-switch' + (settings.headerArt ? ' on' : '')} role="switch" aria-checked={settings.headerArt} aria-label="Header artwork" id="settings-header-art"
              onClick={() => update({ ...settings, headerArt: !settings.headerArt })}>{settings.headerArt ? 'ON' : 'OFF'}</button>
          </div>
          <div className="device-settings-row">
            <label htmlFor="settings-motion"><b>Interface motion</b><small>Applies to navigation and app chrome. Game animations are unchanged.</small></label>
            <select id="settings-motion" value={settings.motion} onChange={event => update({ ...settings, motion: event.target.value as Preferences['motion'] })}>
              <option value="system">System setting</option><option value="reduce">Reduced</option>
            </select>
          </div>
        </Panel>
        <Panel title={<><UserRound size={15}/> Profile</>}>
          <div className="device-settings-profile">
            <ProfilePortrait src={character.portrait} name={character.name}/>
            <div><b>{directory?.account ?? character.name}</b><small>Selected character: {character.name}</small></div>
          </div>
          <div className="device-settings-links"><Link className="action-button soft" to="/profile">View profile <ChevronRight size={14}/></Link>
            <Link className="action-button soft" to="/inventory">Customize <ChevronRight size={14}/></Link></div>
        </Panel>
        <Panel title={<><SlidersHorizontal size={15}/> Startup</>}>
          <div className="device-settings-row">
            <label htmlFor="settings-start-page"><b>Start page</b><small>Opens when you visit the app address. Direct links still work.</small></label>
            <select id="settings-start-page" value={settings.startPage} onChange={event => update({ ...settings, startPage: event.target.value as Preferences['startPage'] })}>
              {Object.entries(startPages).map(([path, label]) => <option key={path} value={path}>{label}</option>)}
            </select>
          </div>
          <div className="device-settings-row">
            <p role="status">{saved ? 'Preferences are saved in this browser.' : 'Browser storage is unavailable. Changes last only until reload.'}</p>
            <button type="button" className="action-button soft" onClick={() => update(defaults)}>Reset defaults</button>
          </div>
        </Panel>
        <Panel title={<><Shield size={15}/> Account</>}>
          {directory?.account ? <>
            <p>Signed in as <b>{directory.account}</b>.</p>
            <div className="device-settings-links"><a className="action-button soft" href="/account">Manage account <ChevronRight size={14}/></a>
              <form action="/logout" method="post"><button className="action-button soft" type="submit"><LogOut size={14}/> Sign out</button></form></div>
          </> : <p>{error ? 'Account status is unavailable.' : directory ? 'No account is connected in this build.' : 'Checking account…'}</p>}
        </Panel>
      </div>
    </div>
  </div>
}
