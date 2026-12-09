import {BookOpen} from 'lucide-react'
import type {ReactNode} from 'react'
import './room-review.css'

export type ReadoutRow={round:number;summary:string;value:string;kind?:string}
export function RoomReadout({title,rows,empty,close,children}:{title:string;rows:readonly ReadoutRow[];empty:string;close?:()=>void;children?:ReactNode}) {
  return <section className="spect-panel room-readout" aria-label={title}>
    <h2><BookOpen size={15} aria-hidden="true"/>{title}</h2>
    {children && <div className="room-readout-summary">{children}</div>}
    <div className="room-readout-body">
      {rows.length ? <ol aria-label={title}>{rows.map(row=><li key={row.round} data-tone={row.kind}>
        <div><small>#{row.round}</small><strong>{row.summary}</strong></div><b>{row.value}</b>
      </li>)}</ol> : <p>{empty}</p>}
    </div>
    {close && <button className="spect-secondary room-readout-close" type="button" onClick={close}>Завершить эфир</button>}
  </section>
}
